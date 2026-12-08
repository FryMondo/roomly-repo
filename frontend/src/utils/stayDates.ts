import { differenceInCalendarDays } from 'date-fns';
import { env } from '@/config/env';
import type { BookedPeriod } from '@/types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseIsoToUtcDate(isoDate: string): Date | null {
  if (!ISO_DATE_RE.test(isoDate)) return null;
  const [yearRaw, monthRaw, dayRaw] = isoDate.split('-');
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  const day = Number(dayRaw);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function isValidIsoDate(value: string): boolean {
  return parseIsoToUtcDate(value) !== null;
}

export function getTodayInTimezone(timezone: string = env.appTimezone): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

export function addDaysToIso(isoDate: string, offsetDays: number): string {
  const parsed = parseIsoToUtcDate(isoDate);
  if (!parsed) return isoDate;
  const shifted = new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate() + offsetDays),
  );
  return shifted.toISOString().slice(0, 10);
}

/**
 * Counts calendar nights between two YYYY-MM-DD dates using UTC midnight dates
 * so local DST transitions never cause off-by-one errors.
 */
export function countNights(checkIn: string, checkOut: string): number {
  const start = parseIsoToUtcDate(checkIn);
  const end = parseIsoToUtcDate(checkOut);
  if (!start || !end) return 0;
  return differenceInCalendarDays(end, start);
}

/**
 * Standard hotel stay interval overlap check on half-open intervals [checkIn, checkOut).
 * Checking out on the same day another guest checks in is allowed.
 */
export function periodsOverlap(a: BookedPeriod, b: BookedPeriod): boolean {
  return a.checkIn < b.checkOut && b.checkIn < a.checkOut;
}

export function findOverlappingPeriod(
  candidate: BookedPeriod,
  bookedPeriods: BookedPeriod[],
): BookedPeriod | undefined {
  return bookedPeriods.find((period) => periodsOverlap(candidate, period));
}

export function getActiveOrUpcomingPeriods(
  bookedPeriods: BookedPeriod[],
  todayIso: string = getTodayInTimezone(),
): BookedPeriod[] {
  return bookedPeriods
    .filter((period) => period.checkOut > todayIso)
    .slice()
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));
}

export function formatDateUk(isoDate: string): string {
  if (!ISO_DATE_RE.test(isoDate)) return isoDate;
  const [year, month, day] = isoDate.split('-');
  return `${day}.${month}.${year}`;
}

export function formatBookedPeriodUk(period: BookedPeriod): string {
  return `${formatDateUk(period.checkIn)} – ${formatDateUk(period.checkOut)}`;
}

/**
 * Returns true when at least ONE calendar night in [windowStart, windowEnd)
 * is not covered by any period in `bookedPeriods`.
 */
export function hasFreeNightInWindow(
  windowStart: string,
  windowEnd: string,
  bookedPeriods: BookedPeriod[],
): boolean {
  if (!isValidIsoDate(windowStart) || !isValidIsoDate(windowEnd) || windowEnd <= windowStart) {
    return true;
  }

  const relevant = bookedPeriods
    .filter(
      (period) =>
        isValidIsoDate(period.checkIn) &&
        isValidIsoDate(period.checkOut) &&
        period.checkOut > period.checkIn &&
        period.checkIn < windowEnd &&
        period.checkOut > windowStart,
    )
    .slice()
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));

  let coveredUntil = windowStart;
  for (const period of relevant) {
    if (period.checkIn > coveredUntil) {
      return true;
    }
    if (period.checkOut > coveredUntil) {
      coveredUntil = period.checkOut;
    }
    if (coveredUntil >= windowEnd) {
      return false;
    }
  }

  return coveredUntil < windowEnd;
}

export function resolveDateFilterWindow(
  dateFrom?: string,
  dateTo?: string,
  todayIso: string = getTodayInTimezone(),
): { start: string; end: string } | null {
  const fromValid = Boolean(dateFrom && isValidIsoDate(dateFrom));
  const toValid = Boolean(dateTo && isValidIsoDate(dateTo));

  if (fromValid && toValid) {
    if (dateTo! > dateFrom!) {
      return { start: dateFrom!, end: dateTo! };
    }
    return null;
  }

  if (fromValid) {
    return { start: dateFrom!, end: addDaysToIso(dateFrom!, 1) };
  }

  if (toValid) {
    if (dateTo! > todayIso) {
      return { start: todayIso, end: dateTo! };
    }
    return null;
  }

  return null;
}

export function isDateRangeInvalid(dateFrom?: string, dateTo?: string): boolean {
  return Boolean(
    dateFrom &&
      dateTo &&
      isValidIsoDate(dateFrom) &&
      isValidIsoDate(dateTo) &&
      dateTo <= dateFrom,
  );
}
