import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db, FieldValue } from '../_shared/admin';
import { z } from 'zod';
import { logAudit } from '../_shared/audit';

const Schema = z.object({
  reservationId: z.string().min(1),
  reason: z.string().min(5).max(500),
  adminOverride: z.boolean().default(false),
});

export const cancelReservation = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');

  const parsed = Schema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError('invalid-argument', parsed.error.message);

  const { reservationId, reason, adminOverride } = parsed.data;
  const role: string = (request.auth.token['role'] as string) ?? '';
  const isAdmin = role === 'super_admin' || role === 'dispatcher';

  const resRef = db.collection('reservations').doc(reservationId);
  const resDoc = await resRef.get();
  if (!resDoc.exists) throw new HttpsError('not-found', 'Reservación no encontrada');

  const res = resDoc.data()!;

  if (!isAdmin && res['customerId'] !== request.auth.uid) {
    throw new HttpsError('permission-denied', 'No autorizado');
  }

  const nonCancellable = ['completado', 'en_progreso'];
  if (!isAdmin && nonCancellable.includes(res['status'] as string)) {
    throw new HttpsError('failed-precondition', 'No se puede cancelar una reservación en progreso o completada');
  }

  // Enforce lead time for customers
  if (!isAdmin && !adminOverride) {
    const cfgDoc = await db.collection('appConfig').doc('main').get();
    const leadHours: number = (cfgDoc.data()?.['cancellationLeadTimeHours'] as number) ?? 24;
    const twDoc = await db.collection('timeWindows').doc(res['timeWindowId'] as string).get();
    const startTime: string = (twDoc.data()?.['startTime'] as string) ?? '00:00';
    const appointmentDt = new Date(`${res['requestedDate']}T${startTime}:00`);
    const hoursUntil = (appointmentDt.getTime() - Date.now()) / 3600000;
    if (hoursUntil < leadHours) {
      throw new HttpsError(
        'failed-precondition',
        `Solo se puede cancelar con al menos ${leadHours}h de anticipación. Quedan ${hoursUntil.toFixed(1)}h.`
      );
    }
  }

  const batch = db.batch();
  batch.update(resRef, {
    status: 'cancelled',
    cancellationReason: reason,
    cancellationRequestedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  // Cancel pending payment
  const paymentsSnap = await db.collection('payments')
    .where('reservationId', '==', reservationId)
    .where('status', 'in', ['pending', 'processing'])
    .get();
  for (const p of paymentsSnap.docs) {
    batch.update(p.ref, { status: 'cancelled', updatedAt: FieldValue.serverTimestamp() });
  }

  await batch.commit();

  if (isAdmin) {
    await logAudit({
      actorAdminId: request.auth.uid,
      actorName: (request.auth.token['name'] as string) ?? '',
      actionType: 'reservation.cancelled', entityType: 'reservation', entityId: reservationId,
      before: { status: res['status'] }, after: { status: 'cancelled', reason },
      description: `Reservación cancelada: ${reason}`,
    });
  }

  return { success: true };
});
