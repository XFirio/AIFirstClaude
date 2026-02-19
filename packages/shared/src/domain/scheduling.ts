/**
 * Scheduling domain logic.
 * 
 * Pure functions — no Firebase dependencies, fully testable.
 * 
 * Inputs:
 *  - Washer shift for a given date
 *  - Existing assigned reservations (with scheduledStart, durationMinutes)
 *  - Available TimeWindows for that day
 *  - Required service duration
 *  - Buffer between jobs (minutes)
 *  - Minimum lead time (hours from now)
 *  - Travel times between consecutive stops
 *
 * Output: list of TimeWindow IDs that are available for a new booking.
 */

export interface TimeSlot {
  startMinutes: number; // minutes from midnight
  endMinutes: number;
}

export interface ExistingJob {
  scheduledStartMinutes: number; // minutes from midnight
  durationMinutes: number;
  travelTimeFromPrevMinutes: number; // travel from previous job to this job
  geoPoint?: { lat: number; lng: number };
}

export interface WasherShift {
  startMinutes: number; // minutes from midnight, e.g. 7*60=420 for 07:00
  endMinutes: number;   // e.g. 19*60=1140 for 19:00
}

export interface SchedulingTimeWindow {
  id: string;
  startMinutes: number;
  endMinutes: number;
}

export interface AvailabilityInput {
  /** Washer's working shift for the target date */
  washerShift: WasherShift;
  /** Already assigned jobs for this washer on the target date, sorted by scheduledStart */
  existingJobs: ExistingJob[];
  /** All time windows defined in the system for this day */
  timeWindows: SchedulingTimeWindow[];
  /** Duration of the requested service in minutes */
  requestedDurationMinutes: number;
  /** Buffer time between consecutive jobs in minutes */
  bufferMinutes: number;
  /** Minutes from "now" (midnight of target date) representing earliest possible start */
  minLeadTimeFromMidnightMinutes: number;
  /** Estimated travel time (minutes) to the new job location from the last job / washer start */
  travelTimeToNewJobMinutes: number;
  /** Estimated travel time (minutes) from new job to the next job (if any next job exists) */
  travelTimeFromNewJobMinutes: number;
}

export interface AvailabilityResult {
  availableWindowIds: string[];
  /** Reason each window was rejected, for debugging */
  windowAnalysis: WindowAnalysis[];
}

export interface WindowAnalysis {
  windowId: string;
  available: boolean;
  reason?: string;
}

/**
 * Convert HH:mm string to minutes from midnight.
 */
export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Convert minutes from midnight to HH:mm string.
 */
export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Given a list of free slots in a washer's timeline (sorted), determine if
 * a new job of requestedDuration + buffer + travel fits within a free slot
 * that also overlaps with the given time window.
 *
 * A time window is "available" if:
 * 1. The window's start is >= minLeadTimeFromMidnightMinutes
 * 2. There exists a free contiguous slot in the washer timeline that:
 *    a. Starts at or before the window's start time + travelTime allowance
 *    b. Has enough room for: travelToNew + requestedDuration + buffer
 *    c. The job's scheduled end doesn't exceed the washer's shift end
 *    d. The job doesn't conflict with any existing job (accounting for travel)
 */
export function computeAvailableWindows(input: AvailabilityInput): AvailabilityResult {
  const {
    washerShift,
    existingJobs,
    timeWindows,
    requestedDurationMinutes,
    bufferMinutes,
    minLeadTimeFromMidnightMinutes,
    travelTimeToNewJobMinutes,
    travelTimeFromNewJobMinutes,
  } = input;

  const windowAnalysis: WindowAnalysis[] = [];

  // Sort existing jobs by start time
  const sortedJobs = [...existingJobs].sort(
    (a, b) => a.scheduledStartMinutes - b.scheduledStartMinutes
  );

  // Build free slots in the washer's shift
  const freeSlots = computeFreeSlots(washerShift, sortedJobs, bufferMinutes);

  for (const window of timeWindows) {
    // Check lead time: window start must be far enough in the future
    if (window.startMinutes < minLeadTimeFromMidnightMinutes) {
      windowAnalysis.push({
        windowId: window.id,
        available: false,
        reason: `Ventana muy próxima: requiere mínimo ${minLeadTimeFromMidnightMinutes} min desde medianoche`,
      });
      continue;
    }

    // Window must fall within washer shift
    if (window.startMinutes < washerShift.startMinutes || window.endMinutes > washerShift.endMinutes) {
      windowAnalysis.push({
        windowId: window.id,
        available: false,
        reason: 'Ventana fuera del turno del lavador',
      });
      continue;
    }

    // The new job would start at: window.startMinutes (customer's requested window start)
    // but we need travel time BEFORE the job
    // Effective start of work = window.startMinutes (we arrive at window start)
    // Actual arrival at customer = window.startMinutes
    // Total time needed in free slot = travelTimeToNew + duration + buffer (+ travelFromNew to next if applicable)
    // requiredSlotDuration = travelTimeToNewJobMinutes + requestedDurationMinutes + bufferMinutes

    const jobStart = window.startMinutes;
    const jobEnd = jobStart + requestedDurationMinutes;

    // Job must not exceed shift
    if (jobEnd > washerShift.endMinutes) {
      windowAnalysis.push({
        windowId: window.id,
        available: false,
        reason: 'El servicio excede el horario del lavador',
      });
      continue;
    }

    // Check if job fits in any free slot
    const fits = freeSlots.some((slot) => {
      // The slot must accommodate: travel to job + job duration + travel from job
      const slotStart = slot.startMinutes;
      const slotEnd = slot.endMinutes;

      // Earliest the washer can start work in this slot (after travel from previous stop)
      const earliestJobStart = slotStart + travelTimeToNewJobMinutes;
      // Latest the job can end so there is still time to travel to the next stop
      const latestJobEnd = slotEnd - travelTimeFromNewJobMinutes;

      // The actual job start must be:
      //   - at or after earliestJobStart (need travel time before job)
      //   - at or after window.startMinutes (customer's window)
      //   - the resulting job end must be within latestJobEnd
      //   - the resulting job end must be within the window end
      const actualJobStart = Math.max(earliestJobStart, window.startMinutes);
      const actualJobEnd = actualJobStart + requestedDurationMinutes;

      return (
        actualJobStart >= window.startMinutes &&
        actualJobEnd <= window.endMinutes &&
        actualJobStart >= earliestJobStart &&
        actualJobEnd <= latestJobEnd
      );
    });

    if (fits) {
      windowAnalysis.push({ windowId: window.id, available: true });
    } else {
      windowAnalysis.push({
        windowId: window.id,
        available: false,
        reason: `No hay espacio libre para: viaje(${travelTimeToNewJobMinutes}min) + servicio(${requestedDurationMinutes}min) + buffer(${bufferMinutes}min)`,
      });
    }
  }

  return {
    availableWindowIds: windowAnalysis
      .filter((w) => w.available)
      .map((w) => w.windowId),
    windowAnalysis,
  };
}

/**
 * Compute free time slots in a washer's shift given existing jobs.
 * Each free slot is a contiguous block of time with no scheduled job.
 * Accounts for buffer between jobs.
 */
export function computeFreeSlots(
  shift: WasherShift,
  sortedJobs: ExistingJob[],
  bufferMinutes: number
): TimeSlot[] {
  const freeSlots: TimeSlot[] = [];
  let cursor = shift.startMinutes;

  for (const job of sortedJobs) {
    const jobEffectiveStart = job.scheduledStartMinutes;
    const jobEffectiveEnd = job.scheduledStartMinutes + job.durationMinutes + bufferMinutes;

    if (jobEffectiveStart > cursor) {
      freeSlots.push({ startMinutes: cursor, endMinutes: jobEffectiveStart });
    }

    cursor = Math.max(cursor, jobEffectiveEnd);
  }

  // Slot after last job
  if (cursor < shift.endMinutes) {
    freeSlots.push({ startMinutes: cursor, endMinutes: shift.endMinutes });
  }

  return freeSlots;
}

/**
 * Compute the minLeadTimeFromMidnightMinutes given:
 * - currentTimeMinutes: minutes from midnight of the TARGET date
 *   (0 if booking for future date, or actual current time if booking for today)
 * - minLeadTimeHours: minimum advance notice in hours
 */
export function computeMinLeadTime(
  currentTimeMinutes: number,
  minLeadTimeHours: number
): number {
  return currentTimeMinutes + minLeadTimeHours * 60;
}

/**
 * Check if a requested date is "today" (same calendar day).
 */
export function isToday(requestedDate: string, nowDate: Date): boolean {
  const requested = new Date(`${requestedDate}T00:00:00`);
  const now = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
  return requested.getTime() === now.getTime();
}
