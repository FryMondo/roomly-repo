import type { ServiceRegistry } from '@/services/contracts';
import { adminMockRepository } from './adminMockRepository';
import { authMockRepository } from './authMockRepository';
import { bookingMockRepository } from './bookingMockRepository';
import { hotelMockRepository } from './hotelMockRepository';
import { managerMockRepository } from './managerMockRepository';
import { roomMockRepository } from './roomMockRepository';

export const mockServices: ServiceRegistry = {
  hotels: hotelMockRepository,
  rooms: roomMockRepository,
  bookings: bookingMockRepository,
  auth: authMockRepository,
  manager: managerMockRepository,
  admin: adminMockRepository,
};
