export interface VehicleMake {
  id: string;
  name: string;
  active: boolean;
  createdAt: Date;
}

export interface VehicleModel {
  id: string;
  makeId: string;
  name: string;
  sizeCategoryId: string;
  active: boolean;
}

export type VehicleSizeName = 'COCHE' | 'CAMIONETA' | 'CAMIONETA_MEDIANA' | 'CAMIONETA_GRANDE' | 'VAN';

export interface VehicleSizeCategory {
  id: string;
  name: VehicleSizeName;
  displayName: string;
  active: boolean;
  sortOrder: number;
}

export type ServiceCode =
  | 'SCW_EXPRESS'
  | 'SCW_ESENCIAL'
  | 'SCW_GOLD'
  | 'SCW_PLATINUM'
  | 'SCW_DELUXE'
  | 'SCW_BLACK';

export interface ServiceType {
  id: string;
  code: ServiceCode;
  name: string;
  description: string;
  includes: string[];
  active: boolean;
  sortOrder: number;
}

export interface PricingMatrix {
  id: string;
  serviceTypeId: string;
  sizeCategoryId: string;
  priceMXN: number;
  updatedAt: Date;
  updatedByAdminId: string;
}

export interface DurationMatrix {
  id: string;
  serviceTypeId: string;
  sizeCategoryId: string;
  durationMinutes: number;
  updatedAt: Date;
  updatedByAdminId: string;
}

export interface TimeWindow {
  id: string;
  label: string;        // e.g. "07:00 - 09:00"
  startTime: string;    // HH:mm
  endTime: string;      // HH:mm
  daysOfWeek: number[]; // 0=Sun, 6=Sat
  active: boolean;
  sortOrder: number;
}

export interface AppConfig {
  id: string;
  bufferMinutes: number;
  minLeadTimeHours: number;
  cancellationLeadTimeHours: number;
  operationZones: OperationZone[];
  updatedAt: Date;
}

export interface OperationZone {
  id: string;
  name: string;
  state: string;
  municipalities: string[];
  active: boolean;
}
