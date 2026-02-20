import { onRequest } from 'firebase-functions/v2/https';
import { db, FieldValue } from '../_shared/admin';
import { stripeWebhookSecret, getStripe } from '../_shared/stripe';

export const stripeWebhook = onRequest(
  { secrets: [stripeWebhookSecret] },
  async (req, res) => {
    if (req.method !== 'POST') { res.status(405).send('Method Not Allowed'); return; }

    const stripe = getStripe();
    const sig = req.headers['stripe-signature'];
    const secret = stripeWebhookSecret.value();

    if (!sig || !secret) { res.status(400).send('Missing signature'); return; }

    let event;
    try {
      event = stripe.webhooks.constructEvent(req.rawBody, sig, secret);
    } catch (err) {
      console.error('Webhook signature failed:', err);
      res.status(400).send('Signature verification failed');
      return;
    }

    try {
      switch (event.type) {
        case 'payment_intent.succeeded': {
          const pi = event.data.object;
          const reservationId = pi.metadata?.['reservationId'];
          if (reservationId) {
            const snap = await db.collection('payments')
              .where('stripePaymentIntentId', '==', pi.id).limit(1).get();
            for (const doc of snap.docs) {
              await doc.ref.update({ status: 'succeeded', updatedAt: FieldValue.serverTimestamp() });
            }
            await db.collection('reservations').doc(reservationId).update({
              status: 'confirmed', updatedAt: FieldValue.serverTimestamp(),
            });
          }
          break;
        }
        case 'payment_intent.payment_failed': {
          const pi = event.data.object;
          const snap = await db.collection('payments')
            .where('stripePaymentIntentId', '==', pi.id).limit(1).get();
          for (const doc of snap.docs) {
            await doc.ref.update({
              status: 'failed',
              failureReason: pi.last_payment_error?.message ?? 'Pago fallido',
              updatedAt: FieldValue.serverTimestamp(),
            });
          }
          break;
        }
        default:
          break;
      }
      res.status(200).json({ received: true });
    } catch (err) {
      console.error('Webhook processing error:', err);
      res.status(500).send('Internal error');
    }
  }
);
