import type { BookedPeriod, Booking } from '@/types';

const STORAGE_KEY = 'roomly_mock_bookings_v1';

function readAll(): Booking[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Booking[]) : [];
  } catch {
    return [];
  }
}

function writeAll(bookings: Booking[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export const sessionBookingsStore = {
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
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  },
};
