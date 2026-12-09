import { describe, expect, it } from 'vitest';
import type { Hotel, Room } from '@/types';
import {
  filterSortPaginateHotels,
  matchesHotelSearch,
  normalizeSearchText,
  roomMatchesCatalogFilters,
} from '@/utils/catalogFilter';
import { buildCatalogSearchParams, parseCatalogSearchParams } from '@/utils/validation';

const DEFAULT_HOTEL_AMENITIES = {
  wifi: true,
  parking: false,
  restaurant: false,
  pool: false,
  gym: false,
  spa: false,
  breakfast: false,
  reception24: true,
  petFriendly: false,
  airportShuttle: false,
};

const DEFAULT_ROOM_AMENITIES = {
  airConditioning: true,
  tv: true,
  balcony: false,
  minibar: false,
  privateBathroom: true,
  workDesk: true,
  safe: false,
  hairdryer: true,
  coffeeMaker: false,
  soundproofing: false,
};

function makeHotel(overrides: Partial<Hotel> & { id: string; name: string; city: string }): Hotel {
  return {
    address: `м. ${overrides.city}, вул. Центральна, буд. 1`,
    shortDescription: 'Короткий опис',
    description: 'Повний опис',
    images: [],
    amenities: { ...DEFAULT_HOTEL_AMENITIES },
    moderationStatus: 'approved',
    createdAt: '2026-10-01T10:00:00.000Z',
    ...overrides,
  };
}

function makeRoom(overrides: Partial<Room> & { id: string; hotelId: string }): Room {
  return {
    roomNumber: '101',
    roomType: 'Standard',
    pricePerNight: 2000,
    capacity: 2,
    images: [],
    amenities: { ...DEFAULT_ROOM_AMENITIES },
    operationalStatus: 'active',
    bookedPeriods: [],
    ...overrides,
  };
}

describe('catalogFilter and catalog URL params', () => {
  it('matches hotel search ignoring Ukrainian address abbreviations, punctuation, and apostrophes', () => {
    const hotel = makeHotel({
      id: 'h-1',
      name: 'Харків Прем’єр Лофт',
      city: 'Харків',
      street: 'Сумська',
      buildingNumber: '42',
      address: 'м. Харків, вул. Сумська, буд. 42',
    });

    expect(normalizeSearchText('м. Харків, вул. Сумська, буд. 42')).toBe('харків сумська 42');
    expect(matchesHotelSearch(hotel, 'Премєр Сумська 42')).toBe(true);
    expect(matchesHotelSearch(hotel, 'вул. Сумська Харків')).toBe(true);
    expect(matchesHotelSearch(hotel, 'Харків Львів')).toBe(false);
  });

  it('filters rooms by price range, guests, room types (OR within types), and date availability', () => {
    const activeDeluxe = makeRoom({
      id: 'r-1',
      hotelId: 'h-1',
      roomType: 'Deluxe',
      pricePerNight: 2800,
      capacity: 3,
      bookedPeriods: [{ checkIn: '2026-11-10', checkOut: '2026-11-12' }],
    });
    const maintenanceSuite = makeRoom({
      id: 'r-2',
      hotelId: 'h-1',
      roomType: 'Suite',
      pricePerNight: 3000,
      capacity: 4,
      operationalStatus: 'maintenance',
    });

    expect(
      roomMatchesCatalogFilters(activeDeluxe, {
        minPrice: 2000,
        maxPrice: 3000,
        guests: 3,
        roomTypes: ['Standard', 'Deluxe'],
        dateFrom: '2026-11-10',
        dateTo: '2026-11-13', // night Nov 12 -> 13 is free
      }),
    ).toBe(true);

    // Fully booked in [Nov 10, Nov 12)
    expect(
      roomMatchesCatalogFilters(activeDeluxe, {
        dateFrom: '2026-11-10',
        dateTo: '2026-11-12',
      }),
    ).toBe(false);

    // Exceeds maxPrice or capacity
    expect(roomMatchesCatalogFilters(activeDeluxe, { maxPrice: 2500 })).toBe(false);
    expect(roomMatchesCatalogFilters(activeDeluxe, { guests: 4 })).toBe(false);

    // Maintenance room is excluded when date window is active
    expect(
      roomMatchesCatalogFilters(maintenanceSuite, {
        dateFrom: '2026-11-10',
        dateTo: '2026-11-15',
      }),
    ).toBe(false);
  });

  it('enforces single-room satisfaction, minRating filtering, and computes minPricePerNight from matching rooms', () => {
    const hotels = [
      makeHotel({ id: 'h-1', name: 'Готель Альфа', city: 'Київ', rating: 4.8, reviewsCount: 50 }),
      makeHotel({ id: 'h-2', name: 'Готель Бета', city: 'Київ', rating: 4.2, reviewsCount: 30 }),
      makeHotel({ id: 'h-3', name: 'Готель Новий', city: 'Київ' }), // unrated
    ];
    const rooms = [
      // h-1 has a cheap 1-guest room and a pricier 3-guest Deluxe room
      makeRoom({ id: 'r-1', hotelId: 'h-1', roomType: 'Standard', pricePerNight: 1200, capacity: 1 }),
      makeRoom({ id: 'r-2', hotelId: 'h-1', roomType: 'Deluxe', pricePerNight: 2900, capacity: 3 }),
      // h-2 has rooms that match separately (cheap OR 3 guests) but none simultaneously
      makeRoom({ id: 'r-3', hotelId: 'h-2', roomType: 'Standard', pricePerNight: 1500, capacity: 1 }),
      makeRoom({ id: 'r-4', hotelId: 'h-2', roomType: 'Suite', pricePerNight: 6000, capacity: 4 }),
      makeRoom({ id: 'r-5', hotelId: 'h-3', roomType: 'Deluxe', pricePerNight: 2500, capacity: 3 }),
    ];

    const filtered = filterSortPaginateHotels(hotels, rooms, {
      minRating: 4.5,
      maxPrice: 3500,
      guests: 3,
    });

    expect(filtered.total).toBe(1);
    expect(filtered.items[0].hotel.id).toBe('h-1');
    expect(filtered.items[0].minPricePerNight).toBe(2900);
    expect(filtered.items[0].matchingRoomsCount).toBe(1);

    // Without minRating, h-2 still fails single-room satisfaction while h-1 and h-3 pass
    const withoutRatingFilter = filterSortPaginateHotels(hotels, rooms, {
      maxPrice: 3500,
      guests: 3,
    });
    expect(withoutRatingFilter.items.map((item) => item.hotel.id)).toEqual(['h-3', 'h-1']);
  });

  it('sorts catalog by price_asc, price_desc, and rating_desc with unrated hotels always last', () => {
    const hotels = [
      makeHotel({ id: 'h-unrated', name: 'Без Оцінки', city: 'Київ' }),
      makeHotel({ id: 'h-low', name: 'Низький Рейтинг', city: 'Львів', rating: 4.5, reviewsCount: 200 }),
      makeHotel({ id: 'h-tie-few', name: 'Високий А', city: 'Одеса', rating: 4.8, reviewsCount: 40 }),
      makeHotel({ id: 'h-tie-many', name: 'Високий Б', city: 'Дніпро', rating: 4.8, reviewsCount: 140 }),
    ];
    const rooms = [
      makeRoom({ id: 'r-1', hotelId: 'h-unrated', pricePerNight: 2200 }),
      makeRoom({ id: 'r-2', hotelId: 'h-low', pricePerNight: 1500 }),
      makeRoom({ id: 'r-3', hotelId: 'h-tie-few', pricePerNight: 3900 }),
      makeRoom({ id: 'r-4', hotelId: 'h-tie-many', pricePerNight: 2800 }),
    ];

    const byPriceAsc = filterSortPaginateHotels(hotels, rooms, { sort: 'price_asc', pageSize: 10 });
    expect(byPriceAsc.items.map((i) => i.hotel.id)).toEqual([
      'h-low',
      'h-unrated',
      'h-tie-many',
      'h-tie-few',
    ]);

    const byPriceDesc = filterSortPaginateHotels(hotels, rooms, { sort: 'price_desc', pageSize: 10 });
    expect(byPriceDesc.items.map((i) => i.hotel.id)).toEqual([
      'h-tie-few',
      'h-tie-many',
      'h-unrated',
      'h-low',
    ]);

    const byRatingDesc = filterSortPaginateHotels(hotels, rooms, { sort: 'rating_desc', pageSize: 10 });
    expect(byRatingDesc.items.map((i) => i.hotel.id)).toEqual([
      'h-tie-many',
      'h-tie-few',
      'h-low',
      'h-unrated',
    ]);
  });

  it('paginates catalog results and clamps out-of-range page numbers', () => {
    const hotels = Array.from({ length: 5 }, (_, idx) =>
      makeHotel({ id: `h-${idx + 1}`, name: `Готель ${idx + 1}`, city: 'Київ' }),
    );
    const rooms = hotels.map((hotel, idx) =>
      makeRoom({ id: `r-${idx + 1}`, hotelId: hotel.id, pricePerNight: 1000 + idx * 500 }),
    );

    const page2 = filterSortPaginateHotels(hotels, rooms, { page: 2, pageSize: 2, sort: 'price_asc' });
    expect(page2.total).toBe(5);
    expect(page2.totalPages).toBe(3);
    expect(page2.page).toBe(2);
    expect(page2.items.map((i) => i.hotel.id)).toEqual(['h-3', 'h-4']);

    const clampedHigh = filterSortPaginateHotels(hotels, rooms, { page: 99, pageSize: 2 });
    expect(clampedHigh.page).toBe(3);
    expect(clampedHigh.items.map((i) => i.hotel.id)).toEqual(['h-5']);

    const clampedLow = filterSortPaginateHotels(hotels, rooms, { page: 0, pageSize: 2 });
    expect(clampedLow.page).toBe(1);
    expect(clampedLow.items).toHaveLength(2);
  });

  it('roundtrips catalog URL search params and drops invalid or default values', () => {
    const raw = new URLSearchParams(
      'q=%20Київ%20&minPrice=1500&maxPrice=4000&guests=2&types=Deluxe,Suite&dateFrom=2026-11-10&dateTo=2026-11-14&minRating=4.5&sort=rating_desc&page=2',
    );
    const parsed = parseCatalogSearchParams(raw);

    expect(parsed).toEqual({
      query: 'Київ',
      minPrice: 1500,
      maxPrice: 4000,
      guests: 2,
      roomTypes: ['Deluxe', 'Suite'],
      dateFrom: '2026-11-10',
      dateTo: '2026-11-14',
      minRating: 4.5,
      sort: 'rating_desc',
      page: 2,
    });

    const rebuilt = buildCatalogSearchParams(parsed);
    expect(parseCatalogSearchParams(rebuilt)).toEqual(parsed);

    // Invalid params fall back safely; default sort & page=1 are omitted when building
    const sanitized = parseCatalogSearchParams(
      new URLSearchParams('minPrice=-10&minRating=9&dateFrom=not-a-date&sort=bogus&page=0'),
    );
    expect(sanitized).toEqual({
      query: undefined,
      minPrice: undefined,
      maxPrice: undefined,
      guests: undefined,
      roomTypes: undefined,
      dateFrom: undefined,
      dateTo: undefined,
      minRating: undefined,
      sort: 'price_asc',
      page: 1,
    });
    expect(buildCatalogSearchParams(sanitized).toString()).toBe('');
  });
});
