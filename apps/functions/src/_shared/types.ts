export type UserRole = 'customer' | 'washer' | 'dispatcher' | 'super_admin';

export type ReservationStatus =
  | 'pending' | 'confirmed' | 'assigned' | 'en_camino'
  | 'en_progreso' | 'completado' | 'cancelled' | 'no_show';

export type PaymentMethod = 'cash' | 'card';
export type PaymentStatus = 'pending' | 'processing' | 'succeeded' | 'failed' | 'refunded' | 'cancelled';

export type AuditActionType =
  | 'reservation.assigned' | 'reservation.reassigned' | 'reservation.cancelled'
  | 'reservation.status_changed' | 'reservation.created' | 'pricing.updated'
  | 'duration.updated' | 'catalog.service.updated' | 'catalog.service.created'
  | 'catalog.vehicle.updated' | 'washer.profile.updated' | 'washer.exception.approved'
  | 'customer.profile.updated' | 'route.plan.created' | 'route.plan.edited'
  | 'config.updated' | 'user.role.changed';

export type AuditEntityType =
  | 'reservation' | 'payment' | 'routePlan' | 'washerProfile' | 'customerProfile'
  | 'serviceType' | 'pricingMatrix' | 'durationMatrix' | 'vehicleModel' | 'appConfig' | 'user';
