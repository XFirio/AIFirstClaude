import {
  computeAvailableWindows,
  computeFreeSlots,
  computeMinLeadTime,
  isToday,
  timeToMinutes,
  minutesToTime,
  WasherShift,
  ExistingJob,
  SchedulingTimeWindow,
} from '../scheduling';

describe('timeToMinutes', () => {
  it('converts HH:mm to minutes from midnight', () => {
    expect(timeToMinutes('07:00')).toBe(420);
    expect(timeToMinutes('12:30')).toBe(750);
    expect(timeToMinutes('00:00')).toBe(0);
    expect(timeToMinutes('23:59')).toBe(1439);
  });
});

describe('minutesToTime', () => {
  it('converts minutes from midnight to HH:mm', () => {
    expect(minutesToTime(420)).toBe('07:00');
    expect(minutesToTime(750)).toBe('12:30');
    expect(minutesToTime(0)).toBe('00:00');
  });
});

describe('computeFreeSlots', () => {
  const shift: WasherShift = { startMinutes: 420, endMinutes: 1140 }; // 07:00-19:00
  const bufferMinutes = 15;

  it('returns entire shift as free when no existing jobs', () => {
    const slots = computeFreeSlots(shift, [], bufferMinutes);
    expect(slots).toHaveLength(1);
    expect(slots[0]).toEqual({ startMinutes: 420, endMinutes: 1140 });
  });

  it('splits shift around a single job', () => {
    const jobs: ExistingJob[] = [
      {
        scheduledStartMinutes: 540, // 09:00
        durationMinutes: 60,
        travelTimeFromPrevMinutes: 0,
      },
    ];
    // Job: 09:00-10:00, + 15min buffer = blocks until 10:15
    const slots = computeFreeSlots(shift, jobs, bufferMinutes);
    expect(slots).toHaveLength(2);
    expect(slots[0]).toEqual({ startMinutes: 420, endMinutes: 540 }); // 07:00-09:00
    expect(slots[1]).toEqual({ startMinutes: 615, endMinutes: 1140 }); // 10:15-19:00
  });

  it('handles multiple jobs with buffers', () => {
    const jobs: ExistingJob[] = [
      { scheduledStartMinutes: 480, durationMinutes: 60, travelTimeFromPrevMinutes: 0 }, // 08:00-09:00
      { scheduledStartMinutes: 660, durationMinutes: 90, travelTimeFromPrevMinutes: 0 }, // 11:00-12:30
    ];
    const slots = computeFreeSlots(shift, jobs, bufferMinutes);
    expect(slots).toHaveLength(3);
    expect(slots[0]).toEqual({ startMinutes: 420, endMinutes: 480 });  // 07:00-08:00
    expect(slots[1]).toEqual({ startMinutes: 555, endMinutes: 660 });  // 09:15-11:00
    expect(slots[2]).toEqual({ startMinutes: 765, endMinutes: 1140 }); // 12:45-19:00
  });

  it('returns empty when job fills entire shift', () => {
    const jobs: ExistingJob[] = [
      { scheduledStartMinutes: 420, durationMinutes: 720, travelTimeFromPrevMinutes: 0 }, // 07:00-19:00
    ];
    const slots = computeFreeSlots(shift, jobs, 0);
    expect(slots).toHaveLength(0);
  });
});

describe('computeAvailableWindows', () => {
  const shift: WasherShift = { startMinutes: 420, endMinutes: 1140 }; // 07:00-19:00

  const timeWindows: SchedulingTimeWindow[] = [
    { id: 'w1', startMinutes: 420, endMinutes: 540 },  // 07:00-09:00
    { id: 'w2', startMinutes: 540, endMinutes: 660 },  // 09:00-11:00
    { id: 'w3', startMinutes: 660, endMinutes: 780 },  // 11:00-13:00
    { id: 'w4', startMinutes: 780, endMinutes: 900 },  // 13:00-15:00
    { id: 'w5', startMinutes: 900, endMinutes: 1020 }, // 15:00-17:00
    { id: 'w6', startMinutes: 1020, endMinutes: 1140 },// 17:00-19:00
  ];

  it('returns all windows when washer is free all day', () => {
    const result = computeAvailableWindows({
      washerShift: shift,
      existingJobs: [],
      timeWindows,
      requestedDurationMinutes: 60,
      bufferMinutes: 15,
      minLeadTimeFromMidnightMinutes: 0,
      travelTimeToNewJobMinutes: 0,
      travelTimeFromNewJobMinutes: 0,
    });
    expect(result.availableWindowIds).toEqual(['w1', 'w2', 'w3', 'w4', 'w5', 'w6']);
  });

  it('excludes windows before min lead time', () => {
    const result = computeAvailableWindows({
      washerShift: shift,
      existingJobs: [],
      timeWindows,
      requestedDurationMinutes: 60,
      bufferMinutes: 15,
      minLeadTimeFromMidnightMinutes: 600, // 10:00
      travelTimeToNewJobMinutes: 0,
      travelTimeFromNewJobMinutes: 0,
    });
    // Windows starting before 600 (10:00) are excluded: w1 (420), w2 (540)
    expect(result.availableWindowIds).not.toContain('w1');
    expect(result.availableWindowIds).not.toContain('w2');
    expect(result.availableWindowIds).toContain('w3');
  });

  it('excludes windows blocked by existing jobs', () => {
    const existingJobs: ExistingJob[] = [
      { scheduledStartMinutes: 540, durationMinutes: 120, travelTimeFromPrevMinutes: 0 }, // 09:00-11:00
    ];
    const result = computeAvailableWindows({
      washerShift: shift,
      existingJobs,
      timeWindows,
      requestedDurationMinutes: 60,
      bufferMinutes: 15,
      minLeadTimeFromMidnightMinutes: 0,
      travelTimeToNewJobMinutes: 0,
      travelTimeFromNewJobMinutes: 0,
    });
    // w2 (09:00-11:00) is blocked by existing job
    expect(result.availableWindowIds).not.toContain('w2');
    expect(result.availableWindowIds).toContain('w1');
    expect(result.availableWindowIds).toContain('w3');
  });

  it('accounts for travel time in availability', () => {
    const existingJobs: ExistingJob[] = [
      { scheduledStartMinutes: 660, durationMinutes: 60, travelTimeFromPrevMinutes: 0 }, // 11:00-12:00
    ];
    const result = computeAvailableWindows({
      washerShift: shift,
      existingJobs,
      timeWindows: [{ id: 'w3', startMinutes: 660, endMinutes: 780 }], // 11:00-13:00
      requestedDurationMinutes: 60,
      bufferMinutes: 15,
      minLeadTimeFromMidnightMinutes: 0,
      travelTimeToNewJobMinutes: 30, // 30 min travel
      travelTimeFromNewJobMinutes: 0,
    });
    // w3 at 11:00 is blocked because job at 11:00 is already there
    expect(result.availableWindowIds).not.toContain('w3');
  });

  it('excludes window when job would exceed shift end', () => {
    const result = computeAvailableWindows({
      washerShift: { startMinutes: 420, endMinutes: 480 }, // 07:00-08:00 (only 60 min)
      existingJobs: [],
      timeWindows: [{ id: 'w1', startMinutes: 420, endMinutes: 540 }],
      requestedDurationMinutes: 90, // needs 90 min but shift is only 60 min
      bufferMinutes: 0,
      minLeadTimeFromMidnightMinutes: 0,
      travelTimeToNewJobMinutes: 0,
      travelTimeFromNewJobMinutes: 0,
    });
    expect(result.availableWindowIds).not.toContain('w1');
  });
});

describe('computeMinLeadTime', () => {
  it('adds lead time hours to current time in minutes', () => {
    // If it is now 10:00 (600 min) and lead time is 3h:
    expect(computeMinLeadTime(600, 3)).toBe(780); // 13:00
  });

  it('handles zero lead time', () => {
    expect(computeMinLeadTime(500, 0)).toBe(500);
  });
});

describe('isToday', () => {
  it('returns true when requested date is today', () => {
    const today = new Date(2025, 0, 15); // Jan 15, 2025
    expect(isToday('2025-01-15', today)).toBe(true);
  });

  it('returns false when requested date is tomorrow', () => {
    const today = new Date(2025, 0, 15);
    expect(isToday('2025-01-16', today)).toBe(false);
  });

  it('returns false when requested date is yesterday', () => {
    const today = new Date(2025, 0, 15);
    expect(isToday('2025-01-14', today)).toBe(false);
  });
});
