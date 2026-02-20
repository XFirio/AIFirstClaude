/**
 * SCW — SpeedyCarWash Firebase Cloud Functions
 * Región: us-central1 (default)
 */

// ─── Auth ─────────────────────────────────────────────────────────────────────
export { onUserCreated } from './auth/onCreate';
export { setUserRole } from './auth/setUserRole';

// ─── Catalogs ─────────────────────────────────────────────────────────────────
export {
  getCatalogs,
  upsertPricing,
  upsertDuration,
  updateAppConfig,
  upsertVehicleMake,
  upsertVehicleModel,
  upsertTimeWindow,
} from './catalogs/index';

// ─── Reservations ─────────────────────────────────────────────────────────────
export { getAvailability } from './reservations/getAvailability';
export { createReservation } from './reservations/createReservation';
export { cancelReservation } from './reservations/cancelReservation';
export { updateReservationStatus } from './reservations/updateStatus';

// ─── Admin ────────────────────────────────────────────────────────────────────
export { assignWasher } from './admin/assignWasher';

// ─── Payments ─────────────────────────────────────────────────────────────────
export { createPaymentIntent } from './payments/createPaymentIntent';
export { confirmCashPayment } from './payments/confirmCashPayment';
export { stripeWebhook } from './payments/stripeWebhook';

// ─── Routing ──────────────────────────────────────────────────────────────────
export { optimizeRoute, editRoutePlanOrder } from './routing/optimizeRoute';
