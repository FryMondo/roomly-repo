import type { BookedPeriod, Booking } from '@/types';
import { addDaysToIso, getTodayInTimezone } from '@/utils/stayDates';
import { readJson, removeKey, writeJson } from './storage';

export const MOCK_BOOKINGS_STORAGE_KEY = 'roomly_mock_bookings_v1';

function buildSeedBookings(): Booking[] {
  const todayIso = getTodayInTimezone();
  const createdBase = '2026-10-05T11:30:00.000Z';

  return [
    {
      id: 'seed-bk-101',
      code: 'RML-101A',
      hotelId: 'hotel-1',
      hotelName: 'SmartHouse Київ',
      roomId: 'room-101',
      roomNumber: '101',
      roomType: 'Standard',
      userId: '11111111-1111-4111-8111-111111111111',
      checkIn: addDaysToIso(todayIso, 3),
      checkOut: addDaysToIso(todayIso, 6),
      guests: 2,
      nights: 3,
      pricePerNight: 1850,
      totalPrice: 5550,
      currency: 'UAH',
      status: 'pending',
      createdAt: createdBase,
    },
    {
      id: 'seed-bk-102',
      code: 'RML-102B',
      hotelId: 'hotel-1',
      hotelName: 'SmartHouse Київ',
      roomId: 'room-104',
      roomNumber: '305',
      roomType: 'Suite',
      userId: '66666666-6666-4666-8666-666666666666',
      checkIn: addDaysToIso(todayIso, 5),
      checkOut: addDaysToIso(todayIso, 8),
      guests: 2,
      nights: 3,
      pricePerNight: 5200,
      totalPrice: 15600,
      currency: 'UAH',
      status: 'confirmed',
      createdAt: '2026-10-04T15:10:00.000Z',
    },
    {
      id: 'seed-bk-201',
      code: 'RML-201C',
      hotelId: 'hotel-2',
      hotelName: 'Гранд Готель Львів',
      roomId: 'room-202',
      roomNumber: '24',
      roomType: 'Suite',
      userId: '77777777-7777-4777-8777-777777777777',
      checkIn: addDaysToIso(todayIso, 7),
      checkOut: addDaysToIso(todayIso, 10),
      guests: 2,
      nights: 3,
      pricePerNight: 5900,
      totalPrice: 17700,
      currency: 'UAH',
      status: 'pending',
      createdAt: '2026-10-04T09:45:00.000Z',
    },
    {
      id: 'seed-bk-202',
      code: 'RML-202D',
      hotelId: 'hotel-2',
      hotelName: 'Гранд Готель Львів',
      roomId: 'room-203',
      roomNumber: '14',
      roomType: 'Standard',
      userId: '11111111-1111-4111-8111-111111111111',
      checkIn: addDaysToIso(todayIso, 12),
      checkOut: addDaysToIso(todayIso, 14),
      guests: 1,
      nights: 2,
      pricePerNight: 2100,
      totalPrice: 4200,
      currency: 'UAH',
      status: 'cancelled',
      createdAt: '2026-10-03T18:20:00.000Z',
    },
    {
      id: 'seed-bk-301',
      code: 'RML-301E',
      hotelId: 'hotel-3',
      hotelName: 'Морський Бриз Одеса',
      roomId: 'room-303',
      roomNumber: '11',
      roomType: 'Standard',
      userId: '66666666-6666-4666-8666-666666666666',
      checkIn: addDaysToIso(todayIso, 4),
      checkOut: addDaysToIso(todayIso, 7),
      guests: 2,
      nights: 3,
      pricePerNight: 1900,
      totalPrice: 5700,
      currency: 'UAH',
      status: 'pending',
      createdAt: '2026-10-05T08:05:00.000Z',
    },
    {
      id: 'seed-bk-401',
      code: 'RML-401F',
      hotelId: 'hotel-4',
      hotelName: 'Карпатський Затишок',
      roomId: 'room-403',
      roomNumber: '2',
      roomType: 'Standard',
      userId: '77777777-7777-4777-8777-777777777777',
      checkIn: addDaysToIso(todayIso, 9),
      checkOut: addDaysToIso(todayIso, 12),
      guests: 2,
      nights: 3,
      pricePerNight: 1550,
      totalPrice: 4650,
      currency: 'UAH',
      status: 'confirmed',
      createdAt: '2026-10-02T14:00:00.000Z',
    },
  ];
}

function readAll(): Booking[] {
  if (typeof window === 'undefined') {
    return buildSeedBookings();
  }

  const parsed = readJson<unknown>(MOCK_BOOKINGS_STORAGE_KEY, null);
  if (!Array.isArray(parsed)) {
    const seeds = buildSeedBookings();
    writeJson(MOCK_BOOKINGS_STORAGE_KEY, seeds);
    return seeds;
  }

  return parsed as Booking[];
}

function writeAll(bookings: Booking[]): void {
  writeJson(MOCK_BOOKINGS_STORAGE_KEY, bookings);
}

export const mockBookingsStore = {
  list(): Booking[] {
    return readAll();
  },

  getById(bookingId: string): Booking | undefined {
    return readAll().find((item) => item.id === bookingId);
  },

  add(booking: Booking): void {
    const next = [booking, ...readAll()];
    writeAll(next);
  },

  updateStatus(bookingId: string, status: Booking['status']): Booking | undefined {
    const all = readAll();
    const index = all.findIndex((item) => item.id === bookingId);
    if (index === -1) return undefined;
    const updated: Booking = { ...all[index], status };
    all[index] = updated;
    writeAll(all);
    return updated;
  },

  getBookedPeriodsForRoom(roomId: string): BookedPeriod[] {
    return readAll()
      .filter((item) => item.roomId === roomId && item.status !== 'cancelled')
      .map((item) => ({ checkIn: item.checkIn, checkOut: item.checkOut }));
  },

  clear(): void {
    removeKey(MOCK_BOOKINGS_STORAGE_KEY);
  },
};
