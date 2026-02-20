import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db, FieldValue } from '../_shared/admin';
import { getStripe, stripeSecretKey } from '../_shared/stripe';
import { z } from 'zod';

const Schema = z.object({
  reservationId: z.string().min(1),
  paymentMethodId: z.string().optional(),
  saveCard: z.boolean().default(false),
});

export const createPaymentIntent = onCall(
  { enforceAppCheck: false, secrets: [stripeSecretKey] },
  async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');
    if (request.auth.token['role'] !== 'customer') throw new HttpsError('permission-denied', 'Solo clientes');

    const parsed = Schema.safeParse(request.data);
    if (!parsed.success) throw new HttpsError('invalid-argument', parsed.error.message);

    const { reservationId, paymentMethodId, saveCard } = parsed.data;
    const customerId = request.auth.uid;

    const resDoc = await db.collection('reservations').doc(reservationId).get();
    if (!resDoc.exists) throw new HttpsError('not-found', 'Reservación no encontrada');
    const res = resDoc.data()!;
    if (res['customerId'] !== customerId) throw new HttpsError('permission-denied', 'No autorizado');

    const stripe = getStripe();

    // Get or create Stripe customer
    const profileDoc = await db.collection('customerProfiles').doc(customerId).get();
    let stripeCustomerId: string = (profileDoc.data()?.['paymentPreferences'] as Record<string, unknown>)?.['stripeCustomerId'] as string ?? '';

    if (!stripeCustomerId) {
      const userDoc = await db.collection('users').doc(customerId).get();
      const user = userDoc.data()!;
      const sc = await stripe.customers.create({
        email: user['email'] as string,
        name: user['name'] as string,
        metadata: { firebaseUid: customerId },
      });
      stripeCustomerId = sc.id;
      await db.collection('customerProfiles').doc(customerId).set(
        { paymentPreferences: { stripeCustomerId } },
        { merge: true }
      );
    }

    const amountCentavos = Math.round((res['priceMXN'] as number) * 100);

    const piParams: Parameters<typeof stripe.paymentIntents.create>[0] = {
      amount: amountCentavos,
      currency: 'mxn',
      customer: stripeCustomerId,
      metadata: { reservationId, customerId },
      description: `SCW - ${res['serviceTypeName']} - ${res['requestedDate']}`,
      ...(saveCard ? { setup_future_usage: 'off_session' } : {}),
      ...(paymentMethodId ? {
        payment_method: paymentMethodId,
        confirm: true,
        return_url: 'scw://payment-complete',
      } : {}),
    };

    const pi = await stripe.paymentIntents.create(piParams);

    // Update payment record
    const paymentsSnap = await db.collection('payments')
      .where('reservationId', '==', reservationId)
      .limit(1).get();
    for (const doc of paymentsSnap.docs) {
      await doc.ref.update({
        stripePaymentIntentId: pi.id,
        stripeCustomerId,
        status: 'processing',
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    return { clientSecret: pi.client_secret, paymentIntentId: pi.id, stripeCustomerId };
  }
);
