export type AuditActionType =
  | 'reservation.assigned'
  | 'reservation.reassigned'
  | 'reservation.cancelled'
  | 'reservation.status_changed'
  | 'reservation.created'
  | 'pricing.updated'
  | 'duration.updated'
  | 'catalog.service.updated'
  | 'catalog.service.created'
  | 'catalog.vehicle.updated'
  | 'washer.profile.updated'
  | 'washer.exception.approved'
  | 'customer.profile.updated'
  | 'route.plan.created'
  | 'route.plan.edited'
  | 'config.updated'
  | 'user.role.changed';

export type AuditEntityType =
  | 'reservation'
  | 'payment'
  | 'routePlan'
  | 'washerProfile'
  | 'customerProfile'
  | 'serviceType'
  | 'pricingMatrix'
  | 'durationMatrix'
  | 'vehicleModel'
  | 'appConfig'
  | 'user';

export interface AuditLog {
  id: string;
  actorAdminId: string;
  actorName: string;
  actionType: AuditActionType;
  entityType: AuditEntityType;
  entityId: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  description: string;
  ip?: string;
  createdAt: Date;
}
