export type UserRole = 'customer' | 'washer' | 'dispatcher' | 'super_admin';

export interface User {
  id: string;
  role: UserRole;
  name: string;
  phone: string;
  email: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerProfile {
  userId: string;
  vehicles: CustomerVehicle[];
  savedAddresses: StructuredAddress[];
  paymentPreferences: PaymentPreference;
  privacyConsent: PrivacyConsent;
  notes?: string;
}

export interface CustomerVehicle {
  id: string;
  makeId: string;
  makeName: string;
  modelId: string;
  modelName: string;
  sizeCategoryId: string;
  year?: number;
  color?: string;
  licensePlate?: string;
  nickname?: string;
}

export interface StructuredAddress {
  id: string;
  alias?: string;
  street: string;
  exteriorNumber: string;
  interiorNumber?: string;
  neighborhood: string;
  municipality: string;
  state: string;
  postalCode: string;
  country: string;
  geoPoint: GeoPoint;
  notes?: string;
  isDefault: boolean;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface PaymentPreference {
  preferredMethod: 'cash' | 'card';
  stripeCustomerId?: string;
  savedCardLast4?: string;
  savedCardBrand?: string;
  savedCardExpMonth?: number;
  savedCardExpYear?: number;
  stripePaymentMethodId?: string;
}

export interface PrivacyConsent {
  acceptedAt: Date;
  ipAddress?: string;
  version: string;
}

export interface WasherProfile {
  userId: string;
  active: boolean;
  defaultStartLocation?: GeoPoint;
  shiftSchedule: ShiftSchedule[];
  exceptions: WasherException[];
  skills?: string[];
  notes?: string;
}

export interface ShiftSchedule {
  id: string;
  dayOfWeek: number; // 0=Sunday, 1=Monday, ..., 6=Saturday
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  active: boolean;
}

export interface WasherException {
  id: string;
  date: string; // YYYY-MM-DD
  type: 'no_assign' | 'day_off';
  justification: string;
  requestedAt: Date;
  approvedAt?: Date;
  approvedByAdminId?: string;
}
