import { ApiError } from '@/api/apiError';
import { httpClient } from '@/api/httpClient';
import type { BookingRepository } from '@/services/contracts';
import type { Booking, CreateBookingInput } from '@/types';
import type { GatewayBookingResponseDto, GatewayCreateBookingDto } from './dto';
import { mapBookingDto } from './mappers';

export const bookingApiRepository: BookingRepository = {
  async create(input: CreateBookingInput): Promise<Booking> {
    const roomId = Number.parseInt(input.roomId, 10);
    if (!Number.isFinite(roomId) || roomId < 1) {
      throw ApiError.fromStatus(400);
    }

    // IMPORTANT: Gateway uses ValidationPipe({ forbidNonWhitelisted: true }).
    // CreateBookingDto accepts ONLY { roomId, userId, checkIn, checkOut } — never send `guests`!
    // Temporary placeholder userId: 1 until Phase 2 resolves UUID vs integer userId from httpOnly session.
    const payload: GatewayCreateBookingDto = {
      roomId,
      userId: 1,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
    };

    const created = await httpClient.post<GatewayBookingResponseDto>('/bookings', payload);
    return mapBookingDto(created, {
      hotelId: input.hotelId,
      guests: input.guests,
    });
  },

  async getById(bookingId: string): Promise<Booking> {
    const dto = await httpClient.get<GatewayBookingResponseDto>(`/bookings/${bookingId}`);
    return mapBookingDto(dto);
  },

  async listMyBookings(): Promise<Booking[]> {
    const list = await httpClient.get<GatewayBookingResponseDto[]>('/bookings');
    return list.map((dto) => mapBookingDto(dto));
  },

  async cancel(bookingId: string): Promise<Booking> {
    const dto = await httpClient.post<GatewayBookingResponseDto>(
      `/bookings/${bookingId}/cancel`,
    );
    return mapBookingDto(dto);
  },
};
