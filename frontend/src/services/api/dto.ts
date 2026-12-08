import type { BookingStatus } from '@/types';

/**
 * Exact HTTP DTOs returned/accepted by Pupsikkk/roomly API Gateway (commit cfd773d).
 * Note: Gateway runs ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }).
 */

export interface GatewayHotelResponseDto {
  id: number;
  name: string;
  city: string;
  address: string;
  createdAt: string;
}

export interface GatewayRoomResponseDto {
  id: number;
  hotelId: number;
  number: string;
  roomType: string;
  /** Decimal on the wire may arrive as number or string depending on encoder. */
  pricePerNight: number | string;
  isAvailable: boolean;
}

export interface GatewayBookingResponseDto {
  id: number;
  roomId: number;
  userId: number;
  checkIn: string;
  checkOut: string;
  status: BookingStatus;
  createdAt: string;
}

export interface GatewayCreateBookingDto {
  roomId: number;
  userId: number;
  checkIn: string;
  checkOut: string;
}

export interface GatewayUserResponseDto {
  id: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface GatewayAuthSessionResponseDto {
  expiresIn: number;
}

export interface GatewaySignInDto {
  email: string;
  password: string;
}

export interface GatewaySignUpDto {
  email: string;
  password: string;
}
