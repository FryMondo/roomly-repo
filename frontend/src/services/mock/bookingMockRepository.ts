import { ApiError } from '@/api/apiError';
import { getDictionary, interpolate } from '@/i18n';
import type { BookingRepository } from '@/services/contracts';
import type { Booking, CreateBookingInput, User } from '@/types';
import {
  countNights,
  findOverlappingPeriod,
  getTodayInTimezone,
  isValidIsoDate,
} from '@/utils/stayDates';
import { mockBookingsStore } from './mockBookingsStore';
import { mockHotelsStore } from './mockHotelsStore';
import { mockRoomsStore } from './mockRoomsStore';
import { getSessionUser } from './mockUsersStore';
import { applyMockRuntime } from './runtime';

function createBookingId(): string {
  const randomSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  const timestamp = Date.now().toString().slice(-4);
  return `bk-${timestamp}-${randomSuffix.toLowerCase()}`;
}

function requireActor(): User {
  const user = getSessionUser();
  if (!user) {
    throw ApiError.fromStatus(401);
  }
  return user;
}

export const bookingMockRepository: BookingRepository = {
  async create(input: CreateBookingInput): Promise<Booking> {
    await applyMockRuntime({ kind: 'write' });
    const dict = getDictionary();

    const hotel = mockHotelsStore.getById(input.hotelId);
    const room = mockRoomsStore.getById(input.roomId);

    if (
      !hotel ||
      (hotel.moderationStatus ?? 'approved') !== 'approved' ||
      !room ||
      room.hotelId !== hotel.id
    ) {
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
      ...mockBookingsStore.getBookedPeriodsForRoom(room.id),
    ];

    const conflict = findOverlappingPeriod(
      { checkIn: input.checkIn, checkOut: input.checkOut },
      combinedPeriods,
    );

    if (conflict) {
      throw ApiError.fromStatus(409);
    }

    const actor = requireActor();
    const nights = countNights(input.checkIn, input.checkOut);
    const id = createBookingId();
    const code = `RML-${id.slice(3).toUpperCase()}`;

    const booking: Booking = {
      id,
      code,
      hotelId: hotel.id,
      hotelName: hotel.name,
      roomId: room.id,
      roomNumber: room.roomNumber,
      roomType: room.roomType,
      userId: actor.id,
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

    mockBookingsStore.add(booking);
    return booking;
  },

  async getById(bookingId: string): Promise<Booking> {
    await applyMockRuntime({ kind: 'read' });
    const actor = requireActor();
    const booking = mockBookingsStore.getById(bookingId);
    if (!booking) {
      throw ApiError.fromStatus(404);
    }
    if (actor.role !== 'ADMIN' && booking.userId !== actor.id) {
      throw ApiError.fromStatus(403);
    }
    return booking;
  },

  async listMyBookings(): Promise<Booking[]> {
    const { forceEmpty } = await applyMockRuntime({ kind: 'read', allowEmpty: true });
    const actor = requireActor();
    if (forceEmpty) {
      return [];
    }
    return mockBookingsStore.list().filter((item) => item.userId === actor.id);
  },

  async cancel(bookingId: string): Promise<Booking> {
    await applyMockRuntime({ kind: 'write' });
    const actor = requireActor();
    const existing = mockBookingsStore.getById(bookingId);
    if (!existing) {
      throw ApiError.fromStatus(404);
    }
    if (actor.role !== 'ADMIN' && existing.userId !== actor.id) {
      throw ApiError.fromStatus(403);
    }
    const updated = mockBookingsStore.updateStatus(bookingId, 'cancelled');
    if (!updated) {
      throw ApiError.fromStatus(404);
    }
    return updated;
  },
};
