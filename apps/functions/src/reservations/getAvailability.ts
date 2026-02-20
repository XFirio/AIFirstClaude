import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db } from '../_shared/admin';
import { z } from 'zod';
import {
  timeToMinutes, isToday, computeMinLeadTime,
  computeAvailableWindowIds, ExistingJob, WasherShift, SchedulingWindow,
} from '../_shared/scheduling';

const Schema = z.object({
  requestedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  serviceTypeId: z.string().min(1),
  sizeCategoryId: z.string().min(1),
  geoPoint: z.object({ lat: z.number(), lng: z.number() }).optional(),
});

/**
 * Returns available time window IDs for a given date + service + vehicle size.
 * Unions availability across all active washers.
 */
export const getAvailability = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');

  const parsed = Schema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError('invalid-argument', parsed.error.message);

  const { requestedDate, serviceTypeId, sizeCategoryId } = parsed.data;

  // Load config
  const cfgDoc = await db.collection('appConfig').doc('main').get();
  const cfg = cfgDoc.data() ?? {};
  const bufferMinutes: number = (cfg['bufferMinutes'] as number) ?? 15;
  const minLeadTimeHours: number = (cfg['minLeadTimeHours'] as number) ?? 3;

  // Load duration
  const durDoc = await db.collection('durationMatrix').doc(`${serviceTypeId}_${sizeCategoryId}`).get();
  if (!durDoc.exists) throw new HttpsError('not-found', 'Duración no configurada para este servicio/vehículo');
  const durationMinutes: number = durDoc.data()!['durationMinutes'] as number;

  // Load time windows for requested day of week
  const dow = new Date(`${requestedDate}T12:00:00`).getDay();
  const twSnap = await db.collection('timeWindows').where('active', '==', true).get();
  const dayWindows: SchedulingWindow[] = twSnap.docs
    .filter(d => ((d.data()['daysOfWeek'] as number[]) ?? []).includes(dow))
    .map(d => ({
      id: d.id,
      startMinutes: timeToMinutes(d.data()['startTime'] as string),
      endMinutes: timeToMinutes(d.data()['endTime'] as string),
    }));

  if (dayWindows.length === 0) {
    return { availableWindowIds: [], reason: 'No hay ventanas configuradas para este día' };
  }

  // Compute lead time cutoff
  const now = new Date();
  let minLeadMinutes = 0;
  if (isToday(requestedDate, now)) {
    minLeadMinutes = computeMinLeadTime(now.getHours() * 60 + now.getMinutes(), minLeadTimeHours);
  }

  // Load all active washers
  const washersSnap = await db.collection('washerProfiles').where('active', '==', true).get();

  const availableSets = await Promise.all(washersSnap.docs.map(async washerDoc => {
    const washerData = washerDoc.data();
    const washerId = washerDoc.id;

    // Check exception for date
    const exceptions = (washerData['exceptions'] as Array<{ date: string; type: string }>) ?? [];
    if (exceptions.some(e => e.date === requestedDate && e.type === 'no_assign')) return [];

    // Find shift for this DOW
    const shifts = (washerData['shiftSchedule'] as Array<{ dayOfWeek: number; startTime: string; endTime: string; active: boolean }>) ?? [];
    const shift = shifts.find(s => s.dayOfWeek === dow && s.active);
    if (!shift) return [];

    const washerShift: WasherShift = {
      startMinutes: timeToMinutes(shift.startTime),
      endMinutes: timeToMinutes(shift.endTime),
    };

    // Load existing assigned reservations
    const existingSnap = await db.collection('reservations')
      .where('assignedWasherId', '==', washerId)
      .where('requestedDate', '==', requestedDate)
      .where('status', 'in', ['assigned', 'confirmed', 'en_camino', 'en_progreso'])
      .get();

    const existingJobs: ExistingJob[] = existingSnap.docs
      .map(d => {
        const data = d.data();
        const start = data['scheduledStart']?.toDate?.() as Date | undefined;
        if (!start) return null;
        return {
          scheduledStartMinutes: start.getHours() * 60 + start.getMinutes(),
          durationMinutes: data['durationMinutes'] as number,
          travelTimeFromPrevMinutes: (data['travelTimeEstimateMinutes'] as number) ?? 0,
        };
      })
      .filter((j): j is ExistingJob => j !== null)
      .sort((a, b) => a.scheduledStartMinutes - b.scheduledStartMinutes);

    return computeAvailableWindowIds(
      washerShift, existingJobs, dayWindows,
      durationMinutes, bufferMinutes, minLeadMinutes,
      20, // travelToMinutes (MVP default, replace with Distance Matrix)
      existingJobs.length > 0 ? 20 : 0, // travelFromMinutes
    );
  }));

  // Union all
  const union = new Set<string>();
  for (const ids of availableSets) for (const id of ids) union.add(id);

  return { availableWindowIds: Array.from(union) };
});
