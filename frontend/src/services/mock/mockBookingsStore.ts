import type { BookedPeriod, Booking } from '@/types';
import { readJson, removeKey, writeJson } from './storage';

export const MOCK_BOOKINGS_STORAGE_KEY = 'roomly_mock_bookings_v1';

function readAll(): Booking[] {
  const parsed = readJson<unknown>(MOCK_BOOKINGS_STORAGE_KEY, []);
  return Array.isArray(parsed) ? (parsed as Booking[]) : [];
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
