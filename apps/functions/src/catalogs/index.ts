import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db, FieldValue } from '../_shared/admin';
import { z } from 'zod';
import { logAudit } from '../_shared/audit';

// ─── Get Catalogs ─────────────────────────────────────────────────────────────
export const getCatalogs = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');

  const [st, sc, makes, models, pricing, durations, tw, cfg] = await Promise.all([
    db.collection('serviceTypes').where('active', '==', true).orderBy('sortOrder').get(),
    db.collection('vehicleSizeCategories').where('active', '==', true).orderBy('sortOrder').get(),
    db.collection('vehicleMakes').where('active', '==', true).orderBy('name').get(),
    db.collection('vehicleModels').where('active', '==', true).get(),
    db.collection('pricingMatrix').get(),
    db.collection('durationMatrix').get(),
    db.collection('timeWindows').where('active', '==', true).orderBy('sortOrder').get(),
    db.collection('appConfig').doc('main').get(),
  ]);

  return {
    serviceTypes: st.docs.map(d => ({ id: d.id, ...d.data() })),
    sizeCategories: sc.docs.map(d => ({ id: d.id, ...d.data() })),
    makes: makes.docs.map(d => ({ id: d.id, ...d.data() })),
    models: models.docs.map(d => ({ id: d.id, ...d.data() })),
    pricing: pricing.docs.map(d => ({ id: d.id, ...d.data() })),
    durations: durations.docs.map(d => ({ id: d.id, ...d.data() })),
    timeWindows: tw.docs.map(d => ({ id: d.id, ...d.data() })),
    config: cfg.exists ? { id: cfg.id, ...cfg.data() } : null,
  };
});

// ─── Upsert Pricing ───────────────────────────────────────────────────────────
const UpsertPricingSchema = z.object({
  serviceTypeId: z.string().min(1),
  sizeCategoryId: z.string().min(1),
  priceMXN: z.number().positive().max(100000),
});

export const upsertPricing = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');
  if (request.auth.token['role'] !== 'super_admin') throw new HttpsError('permission-denied', 'Sin permisos');

  const parsed = UpsertPricingSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError('invalid-argument', parsed.error.message);

  const { serviceTypeId, sizeCategoryId, priceMXN } = parsed.data;
  const docId = `${serviceTypeId}_${sizeCategoryId}`;
  const before = (await db.collection('pricingMatrix').doc(docId).get()).data() ?? null;

  await db.collection('pricingMatrix').doc(docId).set({
    serviceTypeId, sizeCategoryId, priceMXN,
    updatedAt: FieldValue.serverTimestamp(),
    updatedByAdminId: request.auth.uid,
  });

  await logAudit({
    actorAdminId: request.auth.uid,
    actorName: (request.auth.token['name'] as string) ?? '',
    actionType: 'pricing.updated', entityType: 'pricingMatrix', entityId: docId,
    before: before as Record<string, unknown>,
    after: { serviceTypeId, sizeCategoryId, priceMXN },
    description: `Precio: ${serviceTypeId} / ${sizeCategoryId} = $${priceMXN} MXN`,
  });

  return { success: true, docId };
});

// ─── Upsert Duration ──────────────────────────────────────────────────────────
const UpsertDurationSchema = z.object({
  serviceTypeId: z.string().min(1),
  sizeCategoryId: z.string().min(1),
  durationMinutes: z.number().int().positive().max(480),
});

export const upsertDuration = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');
  if (request.auth.token['role'] !== 'super_admin') throw new HttpsError('permission-denied', 'Sin permisos');

  const parsed = UpsertDurationSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError('invalid-argument', parsed.error.message);

  const { serviceTypeId, sizeCategoryId, durationMinutes } = parsed.data;
  const docId = `${serviceTypeId}_${sizeCategoryId}`;

  await db.collection('durationMatrix').doc(docId).set({
    serviceTypeId, sizeCategoryId, durationMinutes,
    updatedAt: FieldValue.serverTimestamp(),
    updatedByAdminId: request.auth.uid,
  });

  await logAudit({
    actorAdminId: request.auth.uid,
    actorName: (request.auth.token['name'] as string) ?? '',
    actionType: 'duration.updated', entityType: 'durationMatrix', entityId: docId,
    before: null, after: { serviceTypeId, sizeCategoryId, durationMinutes },
    description: `Duración: ${serviceTypeId} / ${sizeCategoryId} = ${durationMinutes} min`,
  });

  return { success: true, docId };
});

// ─── Update App Config ────────────────────────────────────────────────────────
const AppConfigSchema = z.object({
  bufferMinutes: z.number().int().min(0).max(120).optional(),
  minLeadTimeHours: z.number().int().min(0).max(48).optional(),
  cancellationLeadTimeHours: z.number().int().min(0).max(168).optional(),
});

export const updateAppConfig = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');
  if (request.auth.token['role'] !== 'super_admin') throw new HttpsError('permission-denied', 'Sin permisos');

  const parsed = AppConfigSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError('invalid-argument', parsed.error.message);

  const before = (await db.collection('appConfig').doc('main').get()).data() ?? null;
  await db.collection('appConfig').doc('main').set(
    { ...parsed.data, updatedAt: FieldValue.serverTimestamp() },
    { merge: true }
  );

  await logAudit({
    actorAdminId: request.auth.uid,
    actorName: (request.auth.token['name'] as string) ?? '',
    actionType: 'config.updated', entityType: 'appConfig', entityId: 'main',
    before: before as Record<string, unknown>,
    after: parsed.data as Record<string, unknown>,
    description: 'Configuración de la app actualizada',
  });

  return { success: true };
});

// ─── Manage Vehicle Make ───────────────────────────────────────────────────────
const VehicleMakeSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1).max(100),
  active: z.boolean().default(true),
});

export const upsertVehicleMake = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');
  if (request.auth.token['role'] !== 'super_admin') throw new HttpsError('permission-denied', 'Sin permisos');

  const parsed = VehicleMakeSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError('invalid-argument', parsed.error.message);

  const { id, name, active } = parsed.data;
  const ref = id ? db.collection('vehicleMakes').doc(id) : db.collection('vehicleMakes').doc();

  await ref.set({ name, active, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  return { success: true, id: ref.id };
});

// ─── Manage Vehicle Model ──────────────────────────────────────────────────────
const VehicleModelSchema = z.object({
  id: z.string().optional(),
  makeId: z.string().min(1),
  name: z.string().min(1).max(100),
  sizeCategoryId: z.string().min(1),
  active: z.boolean().default(true),
});

export const upsertVehicleModel = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');
  if (request.auth.token['role'] !== 'super_admin') throw new HttpsError('permission-denied', 'Sin permisos');

  const parsed = VehicleModelSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError('invalid-argument', parsed.error.message);

  const { id, ...data } = parsed.data;
  const ref = id ? db.collection('vehicleModels').doc(id) : db.collection('vehicleModels').doc();

  await ref.set({ ...data, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  return { success: true, id: ref.id };
});

// ─── Manage Time Windows ──────────────────────────────────────────────────────
const TimeWindowSchema = z.object({
  id: z.string().optional(),
  label: z.string().min(1),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).min(1),
  active: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

export const upsertTimeWindow = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debe iniciar sesión');
  if (request.auth.token['role'] !== 'super_admin') throw new HttpsError('permission-denied', 'Sin permisos');

  const parsed = TimeWindowSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError('invalid-argument', parsed.error.message);

  const { id, ...data } = parsed.data;
  const ref = id ? db.collection('timeWindows').doc(id) : db.collection('timeWindows').doc();

  await ref.set({ ...data, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  return { success: true, id: ref.id };
});
