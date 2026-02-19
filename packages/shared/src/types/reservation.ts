import { GeoPoint, StructuredAddress } from './user';

export type ReservationStatus =
  | 'pending'
  | 'confirmed'
  | 'assigned'
  | 'en_camino'
  | 'en_progreso'
  | 'completado'
  | 'cancelled'
  | 'no_show';

export interface Reservation {
  id: string;
  customerId: string;
  vehicleSnapshot: VehicleSnapshot;
  serviceTypeId: string;
  serviceTypeName: string;
  sizeCategoryId: string;
  requestedDate: string;           // YYYY-MM-DD
  timeWindowId: string;
  timeWindowLabel: string;
  addressSnapshot: StructuredAddress;
  geoPoint: GeoPoint;
  notes?: string;
  status: ReservationStatus;
  assignedWasherId?: string;
  travelTimeEstimateMinutes?: number;
  scheduledStart?: Date;
  scheduledEnd?: Date;
  priceMXN: number;
  durationMinutes: number;
  cancellationReason?: string;
  cancellationRequestedAt?: Date;
  washerNotes?: string;
  jobPhotos?: JobPhotos;
  checklist?: JobChecklist;
  createdAt: Date;
  updatedAt: Date;
}

export interface VehicleSnapshot {
  vehicleId: string;
  makeId: string;
  makeName: string;
  modelId: string;
  modelName: string;
  sizeCategoryId: string;
  sizeCategoryName: string;
  year?: number;
  color?: string;
  licensePlate?: string;
}

export interface JobPhotos {
  beforeUrls: string[];
  afterUrls: string[];
  uploadedAt?: Date;
}

export interface JobChecklist {
  exteriorWash: boolean;
  vacuuming: boolean;
  teflon: boolean;
  decontamination: boolean;
  waxing: boolean;
  upholsteryWash: boolean;
  polishing: boolean;
  completedAt?: Date;
}
