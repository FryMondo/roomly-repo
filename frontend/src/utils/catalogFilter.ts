import type {
  Hotel,
  HotelCatalogItem,
  HotelSortOption,
  HotelsQueryParams,
  PaginatedResult,
  Room,
  RoomFilterParams,
} from '@/types';
import { hasFreeNightInWindow, resolveDateFilterWindow } from './stayDates';

export const CATALOG_PAGE_SIZE = 6;

const ADDRESS_ABBREVIATION_RE =
  /(^|\s)(м|місто|вул|вулиця|просп|пр-т|пр|бульв|бул|б-р|пл|площа|буд|б|р-н|район|кв)\.?(?=\s|$)/giu;

export function normalizeSearchText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/['"`’ʼ]/g, '')
    .replace(/[,.;:!?/\\()[\]{}-]+/g, ' ')
    .replace(ADDRESS_ABBREVIATION_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesHotelSearch(hotel: Hotel, rawQuery: string | undefined): boolean {
  const normalizedQuery = normalizeSearchText(rawQuery ?? '');
  if (!normalizedQuery) return true;

  const tokens = normalizedQuery.split(' ').filter(Boolean);
  if (tokens.length === 0) return true;

  const haystack = normalizeSearchText(
    [
      hotel.name,
      hotel.city,
      hotel.district ?? '',
      hotel.street ?? '',
      hotel.buildingNumber ?? '',
      hotel.address,
    ].join(' '),
  );

  return tokens.every((token) => haystack.includes(token));
}

export function hasActiveRoomFilters(params: RoomFilterParams): boolean {
  return (
    params.minPrice !== undefined ||
    params.maxPrice !== undefined ||
    (params.guests !== undefined && params.guests > 0) ||
    (params.roomTypes !== undefined && params.roomTypes.length > 0) ||
    resolveDateFilterWindow(params.dateFrom, params.dateTo) !== null
  );
}

/**
 * Single-room satisfaction rule:
 * - AND across filter groups (price, guests, roomType, dates)
 * - OR within selected roomTypes
 * A hotel qualifies only when at least ONE room satisfies every active condition simultaneously.
 */
export function roomMatchesCatalogFilters(
  room: Room,
  params: RoomFilterParams,
): boolean {
  if (params.minPrice !== undefined && room.pricePerNight < params.minPrice) {
    return false;
  }
  if (params.maxPrice !== undefined && room.pricePerNight > params.maxPrice) {
    return false;
  }
  if (params.guests !== undefined && params.guests > 0 && room.capacity < params.guests) {
    return false;
  }
  if (params.roomTypes && params.roomTypes.length > 0) {
    const selected = new Set(params.roomTypes.map((type) => type.toLowerCase()));
    if (!selected.has(room.roomType.toLowerCase())) {
      return false;
    }
  }
  const dateWindow = resolveDateFilterWindow(params.dateFrom, params.dateTo);
  if (dateWindow) {
    if (room.operationalStatus !== 'active') {
      return false;
    }
    if (!hasFreeNightInWindow(dateWindow.start, dateWindow.end, room.bookedPeriods)) {
      return false;
    }
  }
  return true;
}

function compareCatalogItems(
  a: HotelCatalogItem,
  b: HotelCatalogItem,
  sort: HotelSortOption,
): number {
  switch (sort) {
    case 'price_asc': {
      const priceA = a.minPricePerNight ?? Number.POSITIVE_INFINITY;
      const priceB = b.minPricePerNight ?? Number.POSITIVE_INFINITY;
      if (priceA !== priceB) return priceA - priceB;
      return a.hotel.name.localeCompare(b.hotel.name, 'uk');
    }
    case 'price_desc': {
      const priceA = a.minPricePerNight ?? Number.NEGATIVE_INFINITY;
      const priceB = b.minPricePerNight ?? Number.NEGATIVE_INFINITY;
      if (priceA !== priceB) return priceB - priceA;
      return a.hotel.name.localeCompare(b.hotel.name, 'uk');
    }
    case 'rating_desc': {
      const ratingA =
        a.hotel.rating !== undefined && Number.isFinite(a.hotel.rating)
          ? a.hotel.rating
          : null;
      const ratingB =
        b.hotel.rating !== undefined && Number.isFinite(b.hotel.rating)
          ? b.hotel.rating
          : null;
      if (ratingA === null && ratingB !== null) return 1;
      if (ratingA !== null && ratingB === null) return -1;
      if (ratingA !== null && ratingB !== null && ratingA !== ratingB) {
        return ratingB - ratingA;
      }
      const reviewsA = a.hotel.reviewsCount ?? 0;
      const reviewsB = b.hotel.reviewsCount ?? 0;
      if (reviewsA !== reviewsB) return reviewsB - reviewsA;
      return a.hotel.name.localeCompare(b.hotel.name, 'uk');
    }
    case 'name_desc':
      return b.hotel.name.localeCompare(a.hotel.name, 'uk');
    case 'name_asc':
    default:
      return a.hotel.name.localeCompare(b.hotel.name, 'uk');
  }
}

export function filterSortPaginateHotels(
  hotels: Hotel[],
  rooms: Room[],
  params: HotelsQueryParams,
): PaginatedResult<HotelCatalogItem> {
  const filtersActive = hasActiveRoomFilters(params);
  const roomsByHotel = new Map<string, Room[]>();

  for (const room of rooms) {
    const list = roomsByHotel.get(room.hotelId);
    if (list) {
      list.push(room);
    } else {
      roomsByHotel.set(room.hotelId, [room]);
    }
  }

  const matched: HotelCatalogItem[] = [];

  for (const hotel of hotels) {
    if (!matchesHotelSearch(hotel, params.query)) {
      continue;
    }

    if (params.minRating !== undefined && params.minRating > 0) {
      if (
        hotel.rating === undefined ||
        !Number.isFinite(hotel.rating) ||
        hotel.rating < params.minRating
      ) {
        continue;
      }
    }

    const hotelRooms = roomsByHotel.get(hotel.id) ?? [];
    const eligibleRooms = filtersActive
      ? hotelRooms.filter((room) => roomMatchesCatalogFilters(room, params))
      : hotelRooms;

    if (filtersActive && eligibleRooms.length === 0) {
      continue;
    }

    const minPricePerNight =
      eligibleRooms.length > 0
        ? Math.min(...eligibleRooms.map((room) => room.pricePerNight))
        : null;

    matched.push({
      hotel,
      minPricePerNight,
      matchingRoomsCount: eligibleRooms.length,
    });
  }

  const sort: HotelSortOption = params.sort ?? 'price_asc';
  matched.sort((a, b) => compareCatalogItems(a, b, sort));

  const pageSize = params.pageSize ?? CATALOG_PAGE_SIZE;
  const total = matched.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const requestedPage = params.page ?? 1;
  const page = Math.min(Math.max(1, requestedPage), totalPages);
  const offset = (page - 1) * pageSize;

  return {
    items: matched.slice(offset, offset + pageSize),
    total,
    page,
    pageSize,
    totalPages,
  };
}
