export interface RoutePlan {
  id: string;
  date: string;           // YYYY-MM-DD
  washerId: string;
  stopReservationIds: string[];
  optimizedOrder: string[];   // reservation IDs in optimized order
  editedOrder?: string[];     // admin-edited order (if different from optimized)
  travelTimeMatrix: TravelTimeEntry[];
  totalEstimatedDurationMinutes: number;
  mapsLink: string;
  createdByAdminId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TravelTimeEntry {
  fromReservationId: string | 'start';
  toReservationId: string;
  durationMinutes: number;
  distanceKm: number;
  cachedAt: Date;
}

export interface TravelTimeCache {
  id: string;              // hash of origin+dest+timeBucket
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  timeBucket: string;      // e.g. "08:00"
  durationMinutes: number;
  distanceKm: number;
  expiresAt: Date;
}
