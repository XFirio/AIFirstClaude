import { z } from 'zod';

export const GeoPointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const StructuredAddressSchema = z.object({
  id: z.string().optional(),
  alias: z.string().max(50).optional(),
  street: z.string().min(1, 'Calle requerida').max(200),
  exteriorNumber: z.string().min(1, 'Número exterior requerido').max(20),
  interiorNumber: z.string().max(20).optional(),
  neighborhood: z.string().min(1, 'Colonia requerida').max(100),
  municipality: z.string().min(1, 'Municipio/Delegación requerido').max(100),
  state: z.string().min(1).max(100),
  postalCode: z.string().regex(/^\d{5}$/, 'Código postal debe tener 5 dígitos'),
  country: z.string().default('México'),
  geoPoint: GeoPointSchema,
  notes: z.string().max(500).optional(),
  isDefault: z.boolean().default(false),
});

export const VehicleSizeNameSchema = z.enum([
  'COCHE',
  'CAMIONETA',
  'CAMIONETA_MEDIANA',
  'CAMIONETA_GRANDE',
  'VAN',
]);

export const ServiceCodeSchema = z.enum([
  'SCW_EXPRESS',
  'SCW_ESENCIAL',
  'SCW_GOLD',
  'SCW_PLATINUM',
  'SCW_DELUXE',
  'SCW_BLACK',
]);

export const PricingMatrixUpsertSchema = z.object({
  serviceTypeId: z.string().min(1),
  sizeCategoryId: z.string().min(1),
  priceMXN: z.number().positive().max(100000),
});

export const DurationMatrixUpsertSchema = z.object({
  serviceTypeId: z.string().min(1),
  sizeCategoryId: z.string().min(1),
  durationMinutes: z.number().int().positive().max(480),
});

export const TimeWindowSchema = z.object({
  label: z.string().min(1),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:mm requerido'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:mm requerido'),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).min(1),
  active: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
}).refine(
  (data) => data.startTime < data.endTime,
  { message: 'La hora de inicio debe ser anterior a la hora de fin' }
);

export const AppConfigUpdateSchema = z.object({
  bufferMinutes: z.number().int().min(0).max(120),
  minLeadTimeHours: z.number().int().min(0).max(48),
  cancellationLeadTimeHours: z.number().int().min(0).max(168),
});
