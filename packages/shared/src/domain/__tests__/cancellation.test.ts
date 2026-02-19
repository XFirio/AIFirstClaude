import { canCancelReservation, canBookSameDay } from '../cancellation';

describe('canCancelReservation', () => {
  const cancellationLeadTimeHours = 24;

  it('allows cancellation when more than 24h before appointment', () => {
    const now = new Date('2025-01-14T10:00:00');
    const result = canCancelReservation({
      reservationDate: '2025-01-16',
      windowStartTime: '09:00',
      now,
      cancellationLeadTimeHours,
      isAdmin: false,
    });
    expect(result.allowed).toBe(true);
    expect(result.hoursUntilAppointment).toBeGreaterThan(24);
  });

  it('denies cancellation when less than 24h before appointment', () => {
    const now = new Date('2025-01-15T12:00:00');
    const result = canCancelReservation({
      reservationDate: '2025-01-16',
      windowStartTime: '09:00',
      now,
      cancellationLeadTimeHours,
      isAdmin: false,
    });
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain('24 horas');
  });

  it('allows cancellation for admin even within 24h', () => {
    const now = new Date('2025-01-15T12:00:00');
    const result = canCancelReservation({
      reservationDate: '2025-01-16',
      windowStartTime: '09:00',
      now,
      cancellationLeadTimeHours,
      isAdmin: true,
    });
    expect(result.allowed).toBe(true);
  });

  it('denies cancellation for past appointments', () => {
    const now = new Date('2025-01-20T10:00:00');
    const result = canCancelReservation({
      reservationDate: '2025-01-15',
      windowStartTime: '09:00',
      now,
      cancellationLeadTimeHours,
      isAdmin: false,
    });
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain('pasó');
  });

  it('allows admin to cancel past appointments', () => {
    const now = new Date('2025-01-20T10:00:00');
    const result = canCancelReservation({
      reservationDate: '2025-01-15',
      windowStartTime: '09:00',
      now,
      cancellationLeadTimeHours,
      isAdmin: true,
    });
    expect(result.allowed).toBe(true);
  });

  it('correctly calculates hours until appointment', () => {
    const now = new Date('2025-01-14T09:00:00');
    const result = canCancelReservation({
      reservationDate: '2025-01-16',
      windowStartTime: '09:00',
      now,
      cancellationLeadTimeHours,
      isAdmin: false,
    });
    expect(result.hoursUntilAppointment).toBeCloseTo(48, 0);
  });
});

describe('canBookSameDay', () => {
  const minLeadTimeHours = 3;

  it('allows booking when more than 3h before window', () => {
    const now = new Date('2025-01-15T06:00:00');
    const result = canBookSameDay('2025-01-15', '10:00', now, minLeadTimeHours);
    expect(result.allowed).toBe(true);
  });

  it('denies booking when less than 3h before window', () => {
    const now = new Date('2025-01-15T08:00:00');
    const result = canBookSameDay('2025-01-15', '09:00', now, minLeadTimeHours);
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain('3 horas');
  });

  it('denies booking when window has already passed', () => {
    const now = new Date('2025-01-15T11:00:00');
    const result = canBookSameDay('2025-01-15', '09:00', now, minLeadTimeHours);
    expect(result.allowed).toBe(false);
  });

  it('allows booking exactly at min lead time boundary', () => {
    const now = new Date('2025-01-15T06:00:00');
    const result = canBookSameDay('2025-01-15', '09:00', now, minLeadTimeHours);
    expect(result.hoursUntilWindow).toBeCloseTo(3, 1);
    expect(result.allowed).toBe(true);
  });
});
