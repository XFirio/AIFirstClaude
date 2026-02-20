/**
 * Inline scheduling helpers (mirrors packages/shared domain logic).
 * Kept inline to avoid monorepo resolution issues in Cloud Functions.
 */

export interface TimeSlot { startMinutes: number; endMinutes: number; }
export interface ExistingJob {
  scheduledStartMinutes: number;
  durationMinutes: number;
  travelTimeFromPrevMinutes: number;
}
export interface WasherShift { startMinutes: number; endMinutes: number; }
export interface SchedulingWindow { id: string; startMinutes: number; endMinutes: number; }

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function isToday(requestedDate: string, now: Date): boolean {
  const req = new Date(`${requestedDate}T00:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return req.getTime() === today.getTime();
}

export function computeMinLeadTime(currentMinutes: number, minLeadTimeHours: number): number {
  return currentMinutes + minLeadTimeHours * 60;
}

export function computeFreeSlots(shift: WasherShift, sortedJobs: ExistingJob[], bufferMinutes: number): TimeSlot[] {
  const slots: TimeSlot[] = [];
  let cursor = shift.startMinutes;
  for (const job of sortedJobs) {
    const jobEnd = job.scheduledStartMinutes + job.durationMinutes + bufferMinutes;
    if (job.scheduledStartMinutes > cursor) slots.push({ startMinutes: cursor, endMinutes: job.scheduledStartMinutes });
    cursor = Math.max(cursor, jobEnd);
  }
  if (cursor < shift.endMinutes) slots.push({ startMinutes: cursor, endMinutes: shift.endMinutes });
  return slots;
}

export function computeAvailableWindowIds(
  shift: WasherShift,
  existingJobs: ExistingJob[],
  windows: SchedulingWindow[],
  durationMinutes: number,
  bufferMinutes: number,
  minLeadMinutes: number,
  travelToMinutes: number,
  travelFromMinutes: number,
): string[] {
  const sorted = [...existingJobs].sort((a, b) => a.scheduledStartMinutes - b.scheduledStartMinutes);
  const freeSlots = computeFreeSlots(shift, sorted, bufferMinutes);
  const available: string[] = [];

  for (const w of windows) {
    if (w.startMinutes < minLeadMinutes) continue;
    if (w.startMinutes < shift.startMinutes || w.endMinutes > shift.endMinutes) continue;
    const jobEnd = w.startMinutes + durationMinutes;
    if (jobEnd > shift.endMinutes) continue;
    const fits = freeSlots.some(slot =>
      slot.startMinutes + travelToMinutes <= w.startMinutes &&
      jobEnd + travelFromMinutes <= slot.endMinutes &&
      w.startMinutes >= slot.startMinutes &&
      jobEnd <= slot.endMinutes
    );
    if (fits) available.push(w.id);
  }
  return available;
}
