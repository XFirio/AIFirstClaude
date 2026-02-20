import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db, FieldValue } from '../_shared/admin';
import { z } from 'zod';
import { logAudit } from '../_shared/audit';

const Schema = z.object({
  reservationId: z.string().min(1),
  washerId: z.string().min(1),
  scheduledStart: z.string().datetime(),
  notes: z.string().optional(),
});

export const assignWasher = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');
  const role: string = (request.auth.token['role'] as string) ?? '';
  if (role !== 'super_admin' && role !== 'dispatcher') {
    throw new HttpsError('permission-denied', 'Solo administradores pueden asignar lavadores');
  }

  const parsed = Schema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError('invalid-argument', parsed.error.message);

  const { reservationId, washerId, scheduledStart, notes } = parsed.data;

  const [resDoc, washerDoc] = await Promise.all([
    db.collection('reservations').doc(reservationId).get(),
    db.collection('washerProfiles').doc(washerId).get(),
  ]);

  if (!resDoc.exists) throw new HttpsError('not-found', 'Reservación no encontrada');
  if (!washerDoc.exists) throw new HttpsError('not-found', 'Lavador no encontrado');

  const res = resDoc.data()!;
  const prevWasherId = (res['assignedWasherId'] as string) ?? null;
  const startDate = new Date(scheduledStart);
  const endDate = new Date(startDate.getTime() + (res['durationMinutes'] as number) * 60000);

  const updates: Record<string, unknown> = {
    assignedWasherId: washerId,
    status: 'assigned',
    scheduledStart: startDate,
    scheduledEnd: endDate,
    updatedAt: FieldValue.serverTimestamp(),
  };
  if (notes) updates['adminNotes'] = notes;

  await db.collection('reservations').doc(reservationId).update(updates);

  await logAudit({
    actorAdminId: request.auth.uid,
    actorName: (request.auth.token['name'] as string) ?? '',
    actionType: prevWasherId ? 'reservation.reassigned' : 'reservation.assigned',
    entityType: 'reservation', entityId: reservationId,
    before: { assignedWasherId: prevWasherId, status: res['status'] },
    after: { assignedWasherId: washerId, status: 'assigned', scheduledStart },
    description: prevWasherId
      ? `Reasignada: ${prevWasherId} → ${washerId}`
      : `Asignada a lavador ${washerId}`,
  });

  return { success: true };
});
