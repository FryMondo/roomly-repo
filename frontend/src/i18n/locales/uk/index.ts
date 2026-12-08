import { bookingUk } from './booking';
import { cabinetsUk } from './cabinets';
import { catalogUk } from './catalog';
import { commonUk } from './common';
import { errorsUk } from './errors';
import { hotelUk } from './hotel';
import { roomsUk } from './rooms';

export const uk = {
  common: commonUk,
  catalog: catalogUk,
  hotel: hotelUk,
  rooms: roomsUk,
  booking: bookingUk,
  errors: errorsUk,
  cabinets: cabinetsUk,
} as const;
