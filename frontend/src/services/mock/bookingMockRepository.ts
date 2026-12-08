import { ApiError } from '@/api/apiError';
import { MOCK_HOTELS } from '@/data/mockHotels';
import { MOCK_ROOMS } from '@/data/mockRooms';
import { interpolate, uk } from '@/i18n';
import type { BookingRepository } from '@/services/contracts';
import { getDevSettings } from '@/services/devSettingsStore';
import type { Booking, CreateBookingInput } from '@/types';
import {
  countNights,
  findOverlappingPeriod,
  getTodayInTimezone,
  isValidIsoDate,
} from '@/utils/stayDates';
import { applyMockRuntime } from './runtime';
import { sessionBookingsStore } from './sessionBookingsStore';

function createBookingId(): string {
  const randomSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  const timestamp = Date.now().toString().slice(-4);
  return `bk-${timestamp}-${randomSuffix.toLowerCase()}`;
}

export const bookingMockRepository: BookingRepository = {
  async create(input: CreateBookingInput): Promise<Booking> {
    await applyMockRuntime({ kind: 'write' });

    const hotel = MOCK_HOTELS.find((item) => item.id === input.hotelId);
    const room = MOCK_ROOMS.find(
      (item) => item.id === input.roomId && item.hotelId === input.hotelId,
    );

    if (!hotel || !room) {
      throw ApiError.fromStatus(404);
    }

    if (room.operationalStatus === 'maintenance') {
      throw ApiError.fromStatus(409, {
        userMessage: uk.rooms.maintenanceNotice,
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
        userMessage: interpolate(uk.booking.validation.guestsMax, {
          capacity: room.capacity,
        }),
      });
    }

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
    const { demoRole } = getDevSettings();
    const userId =
      demoRole === 'GUEST' ? 'demo-guest' : `demo-${demoRole.toLowerCase()}`;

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
    return booking;
  },

  async listMyBookings(): Promise<Booking[]> {
    const { forceEmpty } = await applyMockRuntime({ kind: 'read', allowEmpty: true });
    if (forceEmpty) {
      return [];
    }
    return sessionBookingsStore.list();
  },

  async cancel(bookingId: string): Promise<Booking> {
    await applyMockRuntime({ kind: 'write' });
    const updated = sessionBookingsStore.updateStatus(bookingId, 'cancelled');
    if (!updated) {
      throw ApiError.fromStatus(404);
    }
    return updated;
  },
};
