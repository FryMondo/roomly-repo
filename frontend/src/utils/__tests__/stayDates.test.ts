import { describe, expect, it } from 'vitest';
import {
  addDaysToIso,
  countNights,
  findOverlappingPeriod,
  formatBookedPeriodUk,
  getActiveOrUpcomingPeriods,
  hasFreeNightInWindow,
  isDateRangeInvalid,
  isValidIsoDate,
  periodsOverlap,
  resolveDateFilterWindow,
} from '@/utils/stayDates';

describe('stayDates utilities', () => {
  it('counts calendar nights accurately across month, year, and DST boundaries', () => {
    expect(countNights('2026-03-28', '2026-03-31')).toBe(3); // crosses Kyiv spring DST
    expect(countNights('2026-10-24', '2026-10-27')).toBe(3); // crosses Kyiv autumn DST
    expect(countNights('2026-12-30', '2027-01-02')).toBe(3);
    expect(countNights('2028-02-28', '2028-03-01')).toBe(2); // leap year
    expect(countNights('2026-05-10', '2026-05-10')).toBe(0);
    expect(countNights('2026-05-12', '2026-05-10')).toBe(-2);
    expect(countNights('invalid', '2026-05-10')).toBe(0);
  });

  it('validates ISO calendar dates and rejects invalid or inverted ranges', () => {
    expect(isValidIsoDate('2026-06-15')).toBe(true);
    expect(isValidIsoDate('2028-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('15.06.2026')).toBe(false);

    expect(isDateRangeInvalid('2026-06-15', '2026-06-15')).toBe(true);
    expect(isDateRangeInvalid('2026-06-16', '2026-06-15')).toBe(true);
    expect(isDateRangeInvalid('2026-06-15', '2026-06-16')).toBe(false);
    expect(isDateRangeInvalid('2026-06-15', undefined)).toBe(false);
  });

  it('checks booking overlap on half-open intervals [checkIn, checkOut) without false conflict on checkout/checkIn day', () => {
    const existing = [
      { checkIn: '2026-07-10', checkOut: '2026-07-14' },
      { checkIn: '2026-07-20', checkOut: '2026-07-23' },
    ];

    // Adjacent checkout == checkIn is NOT an overlap
    expect(
      periodsOverlap(
        { checkIn: '2026-07-10', checkOut: '2026-07-14' },
        { checkIn: '2026-07-14', checkOut: '2026-07-17' },
      ),
    ).toBe(false);
    expect(
      findOverlappingPeriod({ checkIn: '2026-07-14', checkOut: '2026-07-20' }, existing),
    ).toBeUndefined();

    // Partial and contained overlaps ARE conflicts
    expect(
      findOverlappingPeriod({ checkIn: '2026-07-13', checkOut: '2026-07-16' }, existing),
    ).toEqual(existing[0]);
    expect(
      findOverlappingPeriod({ checkIn: '2026-07-18', checkOut: '2026-07-25' }, existing),
    ).toEqual(existing[1]);
  });

  it('detects whether at least one free night exists in a flexible date window', () => {
    const contiguous = [
      { checkIn: '2026-08-01', checkOut: '2026-08-03' },
      { checkIn: '2026-08-03', checkOut: '2026-08-06' },
    ];
    // Fully covered by back-to-back bookings -> no free night
    expect(hasFreeNightInWindow('2026-08-01', '2026-08-06', contiguous)).toBe(false);
    // Extending window by 1 night opens 1 free night (Aug 6 -> Aug 7)
    expect(hasFreeNightInWindow('2026-08-01', '2026-08-07', contiguous)).toBe(true);

    const withGap = [
      { checkIn: '2026-08-01', checkOut: '2026-08-03' },
      { checkIn: '2026-08-04', checkOut: '2026-08-06' },
    ];
    // Gap night Aug 3 -> Aug 4 is free
    expect(hasFreeNightInWindow('2026-08-01', '2026-08-06', withGap)).toBe(true);
  });

  it('resolves flexible date filter windows from full, half-open, or invalid bounds', () => {
    const today = '2026-09-10';
    expect(resolveDateFilterWindow('2026-09-12', '2026-09-15', today)).toEqual({
      start: '2026-09-12',
      end: '2026-09-15',
    });
    expect(resolveDateFilterWindow('2026-09-12', undefined, today)).toEqual({
      start: '2026-09-12',
      end: addDaysToIso('2026-09-12', 1),
    });
    expect(resolveDateFilterWindow(undefined, '2026-09-15', today)).toEqual({
      start: today,
      end: '2026-09-15',
    });
    expect(resolveDateFilterWindow('2026-09-15', '2026-09-12', today)).toBeNull();
    expect(resolveDateFilterWindow(undefined, '2026-09-10', today)).toBeNull();
    expect(resolveDateFilterWindow(undefined, undefined, today)).toBeNull();
  });

  it('filters active/upcoming periods sorted by checkIn and formats Ukrainian period labels', () => {
    const periods = [
      { checkIn: '2026-10-01', checkOut: '2026-10-05' }, // past on 2026-10-05
      { checkIn: '2026-10-12', checkOut: '2026-10-15' },
      { checkIn: '2026-10-04', checkOut: '2026-10-07' }, // active on 2026-10-05
    ];

    const upcoming = getActiveOrUpcomingPeriods(periods, '2026-10-05');
    expect(upcoming).toEqual([
      { checkIn: '2026-10-04', checkOut: '2026-10-07' },
      { checkIn: '2026-10-12', checkOut: '2026-10-15' },
    ]);
    expect(formatBookedPeriodUk(upcoming[0])).toBe('04.10.2026 – 07.10.2026');
  });
});
