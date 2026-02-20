import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db, FieldValue } from '../_shared/admin';
import { defineSecret } from 'firebase-functions/params';
import axios from 'axios';
import { z } from 'zod';
import { logAudit } from '../_shared/audit';

const googleMapsApiKey = defineSecret('GOOGLE_MAPS_API_KEY');

const OptimizeSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  washerId: z.string().min(1),
  reservationIds: z.array(z.string()).min(1),
});

const EditOrderSchema = z.object({
  routePlanId: z.string().min(1),
  editedOrder: z.array(z.string()).min(1),
});

function buildMapsLink(
  points: Array<{ lat: number; lng: number }>,
  start?: { lat: number; lng: number }
): string {
  if (points.length === 0) return '';
  const origin = start ? `${start.lat},${start.lng}` : `${points[0].lat},${points[0].lng}`;
  const dest = `${points[points.length - 1].lat},${points[points.length - 1].lng}`;
  const middle = (start ? points : points.slice(1, -1)).map(p => `${p.lat},${p.lng}`).join('|');
  let url = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&travelmode=driving`;
  if (middle) url += `&waypoints=${middle}`;
  return url;
}

export const optimizeRoute = onCall(
  { enforceAppCheck: false, secrets: [googleMapsApiKey] },
  async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');
    const role = (request.auth.token['role'] as string) ?? '';
    if (role !== 'super_admin' && role !== 'dispatcher') {
      throw new HttpsError('permission-denied', 'Solo administradores');
    }

    const parsed = OptimizeSchema.safeParse(request.data);
    if (!parsed.success) throw new HttpsError('invalid-argument', parsed.error.message);

    const { date, washerId, reservationIds } = parsed.data;

    const [washerDoc, ...resDocs] = await Promise.all([
      db.collection('washerProfiles').doc(washerId).get(),
      ...reservationIds.map(id => db.collection('reservations').doc(id).get()),
    ]);

    if (!washerDoc.exists) throw new HttpsError('not-found', 'Lavador no encontrado');

    const reservations: Array<Record<string, unknown>> = resDocs.map(d => {
      if (!d.exists) throw new HttpsError('not-found', `Reservación ${d.id} no encontrada`);
      return { id: d.id, ...(d.data() as Record<string, unknown>) };
    });

    const washerStart = washerDoc.data()!['defaultStartLocation'] as { lat: number; lng: number } | undefined;
    const geoPoints = reservations.map(r => r['geoPoint'] as { lat: number; lng: number });

    let optimizedOrder = [...reservationIds];
    const travelTimeMatrix: Array<{
      fromReservationId: string; toReservationId: string;
      durationMinutes: number; distanceKm: number;
    }> = [];

    const apiKey = googleMapsApiKey.value();
    if (apiKey && geoPoints.length > 0) {
      try {
        const origin = washerStart ? `${washerStart.lat},${washerStart.lng}` : `${geoPoints[0].lat},${geoPoints[0].lng}`;
        const dest = `${geoPoints[geoPoints.length - 1].lat},${geoPoints[geoPoints.length - 1].lng}`;
        const midPoints = geoPoints.slice(washerStart ? 0 : 1, -1).map(p => `${p.lat},${p.lng}`);
        const params: Record<string, string> = { origin, destination: dest, key: apiKey, mode: 'driving' };
        if (midPoints.length > 0) params['waypoints'] = `optimize:true|${midPoints.join('|')}`;

        const resp = await axios.get('https://maps.googleapis.com/maps/api/directions/json', { params });
        const result = resp.data;

        if (result.status === 'OK') {
          const waypointOrder: number[] = result.routes?.[0]?.['waypoint_order'] ?? [];
          const legs = result.routes?.[0]?.legs ?? [];

          if (waypointOrder.length > 0) {
            const inner = reservationIds.slice(1, -1);
            optimizedOrder = [
              reservationIds[0],
              ...waypointOrder.map((i: number) => inner[i]),
              reservationIds[reservationIds.length - 1],
            ];
          }

          for (let i = 0; i < legs.length; i++) {
            const leg = legs[i] as { duration: { value: number }; distance: { value: number } };
            travelTimeMatrix.push({
              fromReservationId: i === 0 ? 'start' : optimizedOrder[i - 1],
              toReservationId: optimizedOrder[i],
              durationMinutes: Math.round(leg.duration.value / 60),
              distanceKm: Math.round(leg.distance.value / 100) / 10,
            });
          }
        }
      } catch (err) {
        console.warn('Google Maps API error, using original order:', err);
      }
    }

    const mapsLink = buildMapsLink(geoPoints, washerStart);
    const routePlanRef = db.collection('routePlans').doc();

    await routePlanRef.set({
      id: routePlanRef.id,
      date, washerId,
      stopReservationIds: reservationIds,
      optimizedOrder, editedOrder: null,
      travelTimeMatrix, mapsLink,
      createdByAdminId: request.auth.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await logAudit({
      actorAdminId: request.auth.uid,
      actorName: (request.auth.token['name'] as string) ?? '',
      actionType: 'route.plan.created', entityType: 'routePlan', entityId: routePlanRef.id,
      after: { washerId, date, stops: reservationIds.length },
      description: `Ruta creada para lavador ${washerId} el ${date} (${reservationIds.length} paradas)`,
    });

    return { routePlanId: routePlanRef.id, optimizedOrder, mapsLink, travelTimeMatrix };
  }
);

export const editRoutePlanOrder = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');
  const role = (request.auth.token['role'] as string) ?? '';
  if (role !== 'super_admin' && role !== 'dispatcher') {
    throw new HttpsError('permission-denied', 'Solo administradores');
  }

  const parsed = EditOrderSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError('invalid-argument', parsed.error.message);

  const { routePlanId, editedOrder } = parsed.data;

  const planRef = db.collection('routePlans').doc(routePlanId);
  const planDoc = await planRef.get();
  if (!planDoc.exists) throw new HttpsError('not-found', 'Plan de ruta no encontrado');

  const planData = planDoc.data()!;
  const geoPoints: Array<{ lat: number; lng: number }> = [];
  for (const resId of editedOrder) {
    const resDoc = await db.collection('reservations').doc(resId).get();
    if (resDoc.exists) geoPoints.push(resDoc.data()!['geoPoint'] as { lat: number; lng: number });
  }

  const washerDoc = await db.collection('washerProfiles').doc(planData['washerId'] as string).get();
  const washerStart = washerDoc.data()?.['defaultStartLocation'] as { lat: number; lng: number } | undefined;
  const mapsLink = buildMapsLink(geoPoints, washerStart);

  await planRef.update({ editedOrder, mapsLink, updatedAt: FieldValue.serverTimestamp() });

  await logAudit({
    actorAdminId: request.auth.uid,
    actorName: (request.auth.token['name'] as string) ?? '',
    actionType: 'route.plan.edited', entityType: 'routePlan', entityId: routePlanId,
    after: { editedOrder },
    description: `Orden de ruta editada manualmente`,
  });

  return { success: true, mapsLink };
});
