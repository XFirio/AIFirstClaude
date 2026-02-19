import { z } from 'zod';
import { GeoPointSchema, StructuredAddressSchema } from './catalog.schema';

export const CreateReservationSchema = z.object({
  vehicleId: z.string().min(1, 'Vehículo requerido'),
  serviceTypeId: z.string().min(1, 'Servicio requerido'),
  requestedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato YYYY-MM-DD requerido'),
  timeWindowId: z.string().min(1, 'Ventana de tiempo requerida'),
  address: StructuredAddressSchema,
  geoPoint: GeoPointSchema,
  notes: z.string().max(500).optional(),
  paymentMethod: z.enum(['cash', 'card']),
  stripePaymentMethodId: z.string().optional(),
});

export const CancelReservationSchema = z.object({
  reservationId: z.string().min(1),
  reason: z.string().min(5, 'Por favor indique el motivo de cancelación').max(500),
  adminOverride: z.boolean().default(false),
});

export const AssignWasherSchema = z.object({
  reservationId: z.string().min(1),
  washerId: z.string().min(1),
  scheduledStart: z.string().datetime(),
  notes: z.string().optional(),
});

export const UpdateReservationStatusSchema = z.object({
  reservationId: z.string().min(1),
  status: z.enum(['en_camino', 'en_progreso', 'completado', 'no_show']),
  washerNotes: z.string().max(500).optional(),
});

export const ConfirmCashPaymentSchema = z.object({
  reservationId: z.string().min(1),
  confirmedBy: z.enum(['client', 'washer']),
});

export const CreateRoutePlanSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  washerId: z.string().min(1),
  reservationIds: z.array(z.string()).min(1),
});

export const UpdateRoutePlanOrderSchema = z.object({
  routePlanId: z.string().min(1),
  editedOrder: z.array(z.string()).min(1),
});

export type CreateReservationInput = z.infer<typeof CreateReservationSchema>;
export type CancelReservationInput = z.infer<typeof CancelReservationSchema>;
export type AssignWasherInput = z.infer<typeof AssignWasherSchema>;
export type UpdateReservationStatusInput = z.infer<typeof UpdateReservationStatusSchema>;
export type CreateRoutePlanInput = z.infer<typeof CreateRoutePlanSchema>;
