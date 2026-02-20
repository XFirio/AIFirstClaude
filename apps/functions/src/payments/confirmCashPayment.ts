import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db, FieldValue } from '../_shared/admin';
import { z } from 'zod';

const Schema = z.object({
  reservationId: z.string().min(1),
  confirmedBy: z.enum(['client', 'washer']),
});

export const confirmCashPayment = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');

  const parsed = Schema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError('invalid-argument', parsed.error.message);

  const { reservationId, confirmedBy } = parsed.data;
  const uid = request.auth.uid;
  const role: string = (request.auth.token['role'] as string) ?? '';

  const resDoc = await db.collection('reservations').doc(reservationId).get();
  if (!resDoc.exists) throw new HttpsError('not-found', 'Reservación no encontrada');
  const res = resDoc.data()!;

  // Authorization
  if (confirmedBy === 'client' && res['customerId'] !== uid) {
    throw new HttpsError('permission-denied', 'Solo el cliente puede confirmar su pago');
  }
  if (confirmedBy === 'washer' && role !== 'washer' && res['assignedWasherId'] !== uid) {
    throw new HttpsError('permission-denied', 'Solo el lavador asignado puede confirmar el pago');
  }

  const paymentsSnap = await db.collection('payments')
    .where('reservationId', '==', reservationId)
    .where('method', '==', 'cash')
    .limit(1).get();

  if (paymentsSnap.empty) throw new HttpsError('not-found', 'Pago en efectivo no encontrado');

  const payDoc = paymentsSnap.docs[0];
  const payment = payDoc.data();
  const confirmations = (payment['confirmations'] as Record<string, unknown>) ?? {};

  const fieldKey = confirmedBy === 'client' ? 'clientConfirmedAt' : 'washerConfirmedAt';
  confirmations[fieldKey] = new Date();

  const bothConfirmed = confirmations['clientConfirmedAt'] && confirmations['washerConfirmedAt'];

  await payDoc.ref.update({
    confirmations,
    status: bothConfirmed ? 'succeeded' : 'pending',
    updatedAt: FieldValue.serverTimestamp(),
  });

  if (bothConfirmed) {
    await db.collection('reservations').doc(reservationId).update({
      status: 'completado',
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  return { success: true, bothConfirmed };
});
