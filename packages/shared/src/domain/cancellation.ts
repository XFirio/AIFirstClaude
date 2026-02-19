/**
 * Cancellation and reschedule rules.
 * Pure functions — no Firebase dependencies.
 */

export interface CancellationRuleInput {
  /** ISO date string of the reservation (YYYY-MM-DD) */
  reservationDate: string;
  /** The time window start (HH:mm) */
  windowStartTime: string;
  /** Current timestamp */
  now: Date;
  /** Minimum hours before appointment to allow cancellation/reschedule */
  cancellationLeadTimeHours: number;
  /** Is the actor an admin (admins can override) */
  isAdmin: boolean;
}

export interface CancellationRuleResult {
  allowed: boolean;
  reason?: string;
  hoursUntilAppointment: number;
}

/**
 * Determine if a cancellation or reschedule is allowed given business rules.
 *
 * Rules:
 * - Customers can cancel/reschedule only with `cancellationLeadTimeHours` hours
 *   of anticipation (default 24h).
 * - Admins can override this restriction.
 * - Reservations already completed, en_progreso, or en_camino cannot be cancelled
 *   by customers (admin-only).
 */
export function canCancelReservation(input: CancellationRuleInput): CancellationRuleResult {
  const { reservationDate, windowStartTime, now, cancellationLeadTimeHours, isAdmin } = input;

  const appointmentDateTime = new Date(`${reservationDate}T${windowStartTime}:00`);
  const diffMs = appointmentDateTime.getTime() - now.getTime();
  const hoursUntilAppointment = diffMs / (1000 * 60 * 60);

  if (isAdmin) {
    return { allowed: true, hoursUntilAppointment };
  }

  if (hoursUntilAppointment < 0) {
    return {
      allowed: false,
      reason: 'No se puede cancelar una cita que ya pasó',
      hoursUntilAppointment,
    };
  }

  if (hoursUntilAppointment < cancellationLeadTimeHours) {
    return {
      allowed: false,
      reason: `Solo se puede cancelar con al menos ${cancellationLeadTimeHours} horas de anticipación. Quedan ${hoursUntilAppointment.toFixed(1)} horas.`,
      hoursUntilAppointment,
    };
  }

  return { allowed: true, hoursUntilAppointment };
}

/**
 * Same rules apply for rescheduling.
 */
export const canRescheduleReservation = canCancelReservation;

/**
 * Check if same-day booking is allowed given minimum lead time.
 *
 * @param requestedDate - YYYY-MM-DD
 * @param windowStartTime - HH:mm
 * @param now - current time
 * @param minLeadTimeHours - minimum hours of advance notice
 */
export function canBookSameDay(
  requestedDate: string,
  windowStartTime: string,
  now: Date,
  minLeadTimeHours: number
): { allowed: boolean; reason?: string; hoursUntilWindow: number } {
  const windowDateTime = new Date(`${requestedDate}T${windowStartTime}:00`);
  const diffMs = windowDateTime.getTime() - now.getTime();
  const hoursUntilWindow = diffMs / (1000 * 60 * 60);

  if (hoursUntilWindow < minLeadTimeHours) {
    return {
      allowed: false,
      reason: `Se requieren al menos ${minLeadTimeHours} horas de anticipación. Esta ventana inicia en ${hoursUntilWindow.toFixed(1)} horas.`,
      hoursUntilWindow,
    };
  }

  return { allowed: true, hoursUntilWindow };
}
