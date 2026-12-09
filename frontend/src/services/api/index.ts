import type { ServiceRegistry } from '@/services/contracts';
import { adminApiRepository } from './adminApiRepository';
import { authApiRepository } from './authApiRepository';
import { bookingApiRepository } from './bookingApiRepository';
import { hotelApiRepository } from './hotelApiRepository';
import { managerApiRepository } from './managerApiRepository';
import { roomApiRepository } from './roomApiRepository';

export const apiServices: ServiceRegistry = {
  hotels: hotelApiRepository,
  rooms: roomApiRepository,
  bookings: bookingApiRepository,
  auth: authApiRepository,
  manager: managerApiRepository,
  admin: adminApiRepository,
};
