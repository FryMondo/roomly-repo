import { ApiError } from '@/api/apiError';
import { MOCK_HOTELS } from '@/data/mockHotels';
import { MOCK_ROOMS } from '@/data/mockRooms';
import { getDictionary, interpolate } from '@/i18n';
import type { BookingRepository } from '@/services/contracts';
import { getDevSettings } from '@/services/devSettingsStore';
import type { Booking, CreateBookingInput } from '@/types';
import {
  countNights,
  findOverlappingPeriod,
  getTodayInTimezone,
  isValidIsoDate,
} from '@/utils/stayDates';
import { getMockUserIdForRole } from './authMockRepository';
import { applyMockRuntime } from './runtime';
import { sessionBookingsStore } from './sessionBookingsStore';

function createBookingId(): string {
  const randomSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  const timestamp = Date.now().toString().slice(-4);
  return `bk-${timestamp}-${randomSuffix.toLowerCase()}`;
}

function getCurrentMockActor() {
  const { demoRole } = getDevSettings();
  return {
    demoRole,
    userId: getMockUserIdForRole(demoRole),
  };
}

export const bookingMockRepository: BookingRepository = {
  async create(input: CreateBookingInput): Promise<Booking> {
    await applyMockRuntime({ kind: 'write' });
    const dict = getDictionary();

    const hotel = MOCK_HOTELS.find((item) => item.id === input.hotelId);
    const room = MOCK_ROOMS.find(
      (item) => item.id === input.roomId && item.hotelId === input.hotelId,
    );

    if (!hotel || !room) {
      throw ApiError.fromStatus(404);
    }

    if (room.operationalStatus === 'maintenance') {
      throw ApiError.fromStatus(409, {
        userMessage: dict.rooms.maintenanceNotice,
      });
    }

    const todayIso = getTodayInTimezone();
    if (
      !isValidIsoDate(input.checkIn) ||
      !isValidIsoDate(input.checkOut) ||
      input.checkIn < todayIso ||
      input.checkOut <= input.checkIn
    ) {
      throw ApiError.fromStatus(400);
    }

    if (input.guests < 1 || input.guests > room.capacity) {
      throw ApiError.fromStatus(400, {
        userMessage: interpolate(dict.booking.validation.guestsMax, {
          capacity: room.capacity,
        }),
      });
    }

    // Availability periods are shared across all users regardless of actor isolation.
    const combinedPeriods = [
      ...room.bookedPeriods,
      ...sessionBookingsStore.getBookedPeriodsForRoom(room.id),
    ];

    const conflict = findOverlappingPeriod(
      { checkIn: input.checkIn, checkOut: input.checkOut },
      combinedPeriods,
    );

    if (conflict) {
      throw ApiError.fromStatus(409);
    }

    const nights = countNights(input.checkIn, input.checkOut);
    const id = createBookingId();
    const code = `RML-${id.slice(3).toUpperCase()}`;
    const { userId } = getCurrentMockActor();

    const booking: Booking = {
      id,
      code,
      hotelId: hotel.id,
      hotelName: hotel.name,
      roomId: room.id,
      roomNumber: room.roomNumber,
      roomType: room.roomType,
      userId,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      guests: input.guests,
      nights,
      pricePerNight: room.pricePerNight,
      totalPrice: nights * room.pricePerNight,
      currency: 'UAH',
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    sessionBookingsStore.add(booking);
    return booking;
  },

  async getById(bookingId: string): Promise<Booking> {
    await applyMockRuntime({ kind: 'read' });
    const booking = sessionBookingsStore.getById(bookingId);
    if (!booking) {
      throw ApiError.fromStatus(404);
    }
    const { demoRole, userId } = getCurrentMockActor();
    if (demoRole !== 'ADMIN' && booking.userId !== userId) {
      throw ApiError.fromStatus(403);
    }
    return booking;
  },

  async listMyBookings(): Promise<Booking[]> {
    const { forceEmpty } = await applyMockRuntime({ kind: 'read', allowEmpty: true });
    if (forceEmpty) {
      return [];
    }
    const { userId } = getCurrentMockActor();
    return sessionBookingsStore.list().filter((item) => item.userId === userId);
  },

  async cancel(bookingId: string): Promise<Booking> {
    await applyMockRuntime({ kind: 'write' });
    const existing = sessionBookingsStore.getById(bookingId);
    if (!existing) {
      throw ApiError.fromStatus(404);
    }
    const { demoRole, userId } = getCurrentMockActor();
    if (demoRole !== 'ADMIN' && existing.userId !== userId) {
      throw ApiError.fromStatus(403);
    }
    const updated = sessionBookingsStore.updateStatus(bookingId, 'cancelled');
    if (!updated) {
      throw ApiError.fromStatus(404);
    }
    return updated;
  },
};
