import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { auth as adminAuth, db, FieldValue } from '../_shared/admin';
import { z } from 'zod';
import { logAudit } from '../_shared/audit';

const SetRoleSchema = z.object({
  targetUserId: z.string().min(1),
  role: z.enum(['customer', 'washer', 'dispatcher', 'super_admin']),
});

export const setUserRole = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');
  if (request.auth.token['role'] !== 'super_admin') {
    throw new HttpsError('permission-denied', 'Solo super administradores pueden cambiar roles');
  }

  const parsed = SetRoleSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError('invalid-argument', parsed.error.message);

  const { targetUserId, role } = parsed.data;

  const userDoc = await db.collection('users').doc(targetUserId).get();
  const prevRole = userDoc.data()?.['role'] ?? 'unknown';

  await Promise.all([
    adminAuth.setCustomUserClaims(targetUserId, { role }),
    db.collection('users').doc(targetUserId).update({ role, updatedAt: FieldValue.serverTimestamp() }),
  ]);

  // If promoted to washer, create washer profile if missing
  if (role === 'washer') {
    const washerRef = db.collection('washerProfiles').doc(targetUserId);
    const washerDoc = await washerRef.get();
    if (!washerDoc.exists) {
      await washerRef.set({
        userId: targetUserId,
        active: true,
        shiftSchedule: [],
        exceptions: [],
        createdAt: FieldValue.serverTimestamp(),
      });
    }
  }

  await logAudit({
    actorAdminId: request.auth.uid,
    actorName: (request.auth.token['name'] as string) ?? '',
    actionType: 'user.role.changed',
    entityType: 'user',
    entityId: targetUserId,
    before: { role: prevRole },
    after: { role },
    description: `Rol cambiado de ${prevRole} a ${role} para usuario ${targetUserId}`,
  });

  return { success: true, userId: targetUserId, role };
});
