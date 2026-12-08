import type { ServiceRegistry } from '@/services/contracts';
import { authMockRepository } from './authMockRepository';
import { bookingMockRepository } from './bookingMockRepository';
import { hotelMockRepository } from './hotelMockRepository';
import { roomMockRepository } from './roomMockRepository';

export const mockServices: ServiceRegistry = {
  hotels: hotelMockRepository,
  rooms: roomMockRepository,
  bookings: bookingMockRepository,
  auth: authMockRepository,
};
