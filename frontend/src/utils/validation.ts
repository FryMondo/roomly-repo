import { z } from 'zod';
import { getDictionary, interpolate, type Locale } from '@/i18n';
import type { HotelSortOption, HotelsQueryParams, Room, RoomFilterParams } from '@/types';
import {
  findOverlappingPeriod,
  formatBookedPeriodUk,
  isValidIsoDate,
} from './stayDates';

export interface BookingFormValues {
  checkIn: string;
  checkOut: string;
  guests: number;
}

export function createBookingFormSchema(room: Room, todayIso: string, locale?: Locale) {
  const dict = getDictionary(locale);
  return z
    .object({
      checkIn: z
        .string()
        .trim()
        .min(1, dict.booking.validation.checkInRequired)
        .refine(isValidIsoDate, dict.booking.validation.checkInRequired),
      checkOut: z
        .string()
        .trim()
        .min(1, dict.booking.validation.checkOutRequired)
        .refine(isValidIsoDate, dict.booking.validation.checkOutRequired),
      guests: z.coerce
        .number({ invalid_type_error: dict.booking.validation.guestsMin })
        .int(dict.booking.validation.guestsMin)
        .min(1, dict.booking.validation.guestsMin)
        .max(
          room.capacity,
          interpolate(dict.booking.validation.guestsMax, { capacity: room.capacity }),
        ),
    })
    .superRefine((values, ctx) => {
      if (values.checkIn < todayIso) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['checkIn'],
          message: dict.booking.validation.checkInPast,
        });
      }

      if (values.checkOut <= values.checkIn) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['checkOut'],
          message: dict.booking.validation.checkOutAfterCheckIn,
        });
        return;
      }

      const overlap = findOverlappingPeriod(
        { checkIn: values.checkIn, checkOut: values.checkOut },
        room.bookedPeriods,
      );

      if (overlap) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['checkOut'],
          message: interpolate(dict.booking.validation.datesOverlap, {
            period: formatBookedPeriodUk(overlap),
          }),
        });
      }
    });
}

const VALID_SORTS = new Set<HotelSortOption>([
  'price_asc',
  'price_desc',
  'rating_desc',
  'name_asc',
  'name_desc',
]);

function parseOptionalPositiveNumber(raw: string | null): number | undefined {
  if (!raw || raw.trim() === '') return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function parseOptionalMinRating(raw: string | null): number | undefined {
  if (!raw || raw.trim() === '') return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 && parsed <= 5 ? parsed : undefined;
}

function parseOptionalIsoDate(raw: string | null): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed || !isValidIsoDate(trimmed)) return undefined;
  return trimmed;
}

export function parseRoomFilterSearchParams(searchParams: URLSearchParams): RoomFilterParams {
  const minPrice = parseOptionalPositiveNumber(searchParams.get('minPrice'));
  const maxPrice = parseOptionalPositiveNumber(searchParams.get('maxPrice'));
  const guestsRaw = parseOptionalPositiveNumber(searchParams.get('guests'));
  const guests = guestsRaw !== undefined && guestsRaw >= 1 ? Math.floor(guestsRaw) : undefined;
  const typesRaw = searchParams.get('types');
  const roomTypes = typesRaw
    ? typesRaw
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : undefined;
  const dateFrom = parseOptionalIsoDate(searchParams.get('dateFrom'));
  const dateTo = parseOptionalIsoDate(searchParams.get('dateTo'));

  return {
    minPrice,
    maxPrice,
    guests,
    roomTypes: roomTypes && roomTypes.length > 0 ? roomTypes : undefined,
    dateFrom,
    dateTo,
  };
}

export function buildRoomFilterSearchParams(
  params: RoomFilterParams,
  page?: number,
): URLSearchParams {
  const next = new URLSearchParams();
  if (params.minPrice !== undefined) next.set('minPrice', String(params.minPrice));
  if (params.maxPrice !== undefined) next.set('maxPrice', String(params.maxPrice));
  if (params.guests !== undefined && params.guests > 0) next.set('guests', String(params.guests));
  if (params.roomTypes && params.roomTypes.length > 0) {
    next.set('types', params.roomTypes.join(','));
  }
  if (params.dateFrom && isValidIsoDate(params.dateFrom)) {
    next.set('dateFrom', params.dateFrom);
  }
  if (params.dateTo && isValidIsoDate(params.dateTo)) {
    next.set('dateTo', params.dateTo);
  }
  if (page && page > 1) {
    next.set('page', String(page));
  }
  return next;
}

export function buildRoomFilterQueryString(params: RoomFilterParams): string {
  const qs = buildRoomFilterSearchParams(params).toString();
  return qs ? `?${qs}` : '';
}

export function hasAnyFilterInput(params: RoomFilterParams): boolean {
  return Boolean(
    params.minPrice !== undefined ||
      params.maxPrice !== undefined ||
      (params.guests !== undefined && params.guests > 0) ||
      (params.roomTypes && params.roomTypes.length > 0) ||
      params.dateFrom ||
      params.dateTo,
  );
}

export function parseCatalogSearchParams(searchParams: URLSearchParams): HotelsQueryParams {
  const query = searchParams.get('q')?.trim() || undefined;
  const roomFilters = parseRoomFilterSearchParams(searchParams);
  const minRating = parseOptionalMinRating(searchParams.get('minRating'));
  const sortRaw = searchParams.get('sort') as HotelSortOption | null;
  const sort: HotelSortOption = sortRaw && VALID_SORTS.has(sortRaw) ? sortRaw : 'price_asc';
  const pageRaw = parseOptionalPositiveNumber(searchParams.get('page'));
  const page = pageRaw !== undefined && pageRaw >= 1 ? Math.floor(pageRaw) : 1;

  return {
    query,
    ...roomFilters,
    minRating,
    sort,
    page,
  };
}

export function buildCatalogSearchParams(params: HotelsQueryParams): URLSearchParams {
  const next = new URLSearchParams();
  if (params.query?.trim()) next.set('q', params.query.trim());
  const filterParams = buildRoomFilterSearchParams(params);
  filterParams.forEach((value, key) => {
    next.set(key, value);
  });
  if (
    params.minRating !== undefined &&
    Number.isFinite(params.minRating) &&
    params.minRating > 0 &&
    params.minRating <= 5
  ) {
    next.set('minRating', String(params.minRating));
  }
  if (params.sort && params.sort !== 'price_asc') {
    next.set('sort', params.sort);
  }
  if (params.page && params.page > 1) {
    next.set('page', String(params.page));
  }
  return next;
}
