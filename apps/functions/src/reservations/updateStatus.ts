import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db, FieldValue } from '../_shared/admin';
import { z } from 'zod';

const Schema = z.object({
  reservationId: z.string().min(1),
  status: z.enum(['en_camino', 'en_progreso', 'completado', 'no_show']),
  washerNotes: z.string().max(500).optional(),
});

export const updateReservationStatus = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');

  const role: string = (request.auth.token['role'] as string) ?? '';
  const parsed = Schema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError('invalid-argument', parsed.error.message);

  const { reservationId, status, washerNotes } = parsed.data;

  const resRef = db.collection('reservations').doc(reservationId);
  const doc = await resRef.get();
  if (!doc.exists) throw new HttpsError('not-found', 'Reservación no encontrada');

  const res = doc.data()!;

  if (role === 'washer' && res['assignedWasherId'] !== request.auth.uid) {
    throw new HttpsError('permission-denied', 'No eres el lavador asignado');
  }

  const updates: Record<string, unknown> = { status, updatedAt: FieldValue.serverTimestamp() };
  if (washerNotes) updates['washerNotes'] = washerNotes;
  if (status === 'en_progreso') updates['actualStart'] = FieldValue.serverTimestamp();
  if (status === 'completado') updates['actualEnd'] = FieldValue.serverTimestamp();

  await resRef.update(updates);
  return { success: true };
});
