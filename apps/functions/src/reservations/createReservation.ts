import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db, FieldValue } from '../_shared/admin';
import { z } from 'zod';

const Schema = z.object({
  vehicleId: z.string().min(1),
  serviceTypeId: z.string().min(1),
  sizeCategoryId: z.string().min(1),
  requestedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeWindowId: z.string().min(1),
  address: z.object({
    street: z.string().min(1),
    exteriorNumber: z.string().min(1),
    interiorNumber: z.string().optional(),
    neighborhood: z.string().min(1),
    municipality: z.string().min(1),
    state: z.string().min(1),
    postalCode: z.string().regex(/^\d{5}$/),
    country: z.string().default('México'),
    notes: z.string().optional(),
  }),
  geoPoint: z.object({ lat: z.number(), lng: z.number() }),
  notes: z.string().max(500).optional(),
  paymentMethod: z.enum(['cash', 'card']),
  stripePaymentMethodId: z.string().optional(),
});

export const createReservation = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');
  if (request.auth.token['role'] !== 'customer') {
    throw new HttpsError('permission-denied', 'Solo clientes pueden crear reservaciones');
  }

  const parsed = Schema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError('invalid-argument', parsed.error.message);

  const data = parsed.data;
  const customerId = request.auth.uid;

  // Parallel loads
  const [pricingDoc, durationDoc, twDoc, profileDoc, serviceDoc] = await Promise.all([
    db.collection('pricingMatrix').doc(`${data.serviceTypeId}_${data.sizeCategoryId}`).get(),
    db.collection('durationMatrix').doc(`${data.serviceTypeId}_${data.sizeCategoryId}`).get(),
    db.collection('timeWindows').doc(data.timeWindowId).get(),
    db.collection('customerProfiles').doc(customerId).get(),
    db.collection('serviceTypes').doc(data.serviceTypeId).get(),
  ]);

  if (!pricingDoc.exists) throw new HttpsError('not-found', 'Precio no configurado para este servicio/vehículo');
  if (!durationDoc.exists) throw new HttpsError('not-found', 'Duración no configurada');
  if (!twDoc.exists) throw new HttpsError('not-found', 'Ventana de tiempo no encontrada');

  const priceMXN: number = pricingDoc.data()!['priceMXN'] as number;
  const durationMinutes: number = durationDoc.data()!['durationMinutes'] as number;
  const timeWindowLabel: string = twDoc.data()!['label'] as string;
  const serviceTypeName: string = (serviceDoc.data()?.['name'] as string) ?? data.serviceTypeId;

  // Find vehicle in customer profile
  const vehicles = (profileDoc.data()?.['vehicles'] as Array<Record<string, unknown>>) ?? [];
  const vehicle = vehicles.find(v => v['id'] === data.vehicleId);
  if (!vehicle) throw new HttpsError('not-found', 'Vehículo no encontrado en tu perfil');

  const reservationRef = db.collection('reservations').doc();
  const paymentRef = db.collection('payments').doc();

  const batch = db.batch();

  batch.set(reservationRef, {
    id: reservationRef.id,
    customerId,
    vehicleSnapshot: {
      vehicleId: data.vehicleId,
      makeId: vehicle['makeId'] ?? '',
      makeName: vehicle['makeName'] ?? '',
      modelId: vehicle['modelId'] ?? '',
      modelName: vehicle['modelName'] ?? '',
      sizeCategoryId: data.sizeCategoryId,
      sizeCategoryName: vehicle['sizeCategoryName'] ?? '',
      year: vehicle['year'] ?? null,
      color: vehicle['color'] ?? null,
      licensePlate: vehicle['licensePlate'] ?? null,
    },
    serviceTypeId: data.serviceTypeId,
    serviceTypeName,
    sizeCategoryId: data.sizeCategoryId,
    requestedDate: data.requestedDate,
    timeWindowId: data.timeWindowId,
    timeWindowLabel,
    addressSnapshot: { ...data.address, id: '', isDefault: false },
    geoPoint: data.geoPoint,
    notes: data.notes ?? null,
    status: 'pending',
    assignedWasherId: null,
    scheduledStart: null,
    scheduledEnd: null,
    travelTimeEstimateMinutes: null,
    priceMXN,
    durationMinutes,
    paymentMethod: data.paymentMethod,
    cancellationReason: null,
    washerNotes: null,
    jobPhotos: { beforeUrls: [], afterUrls: [] },
    checklist: {
      exteriorWash: false, vacuuming: false, teflon: false,
      decontamination: false, waxing: false, upholsteryWash: false, polishing: false,
    },
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  batch.set(paymentRef, {
    id: paymentRef.id,
    reservationId: reservationRef.id,
    customerId,
    method: data.paymentMethod,
    provider: data.paymentMethod === 'card' ? 'stripe' : 'cash',
    amountMXN: priceMXN,
    currency: 'MXN',
    status: 'pending',
    stripePaymentIntentId: null,
    stripePaymentMethodId: data.stripePaymentMethodId ?? null,
    confirmations: {},
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  await batch.commit();

  return { success: true, reservationId: reservationRef.id, paymentId: paymentRef.id, priceMXN, durationMinutes };
});
