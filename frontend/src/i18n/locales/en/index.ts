import type { Dictionary } from '../../index';
import { bookingEn } from './booking';
import { cabinetsEn } from './cabinets';
import { catalogEn } from './catalog';
import { commonEn } from './common';
import { errorsEn } from './errors';
import { hotelEn } from './hotel';
import { roomsEn } from './rooms';

export const en: Dictionary = {
  common: commonEn,
  catalog: catalogEn,
  hotel: hotelEn,
  rooms: roomsEn,
  booking: bookingEn,
  errors: errorsEn,
  cabinets: cabinetsEn,
};
