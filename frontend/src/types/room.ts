import type { MediaImage } from './hotel';

export const KNOWN_ROOM_TYPES = ['Standard', 'Deluxe', 'Family', 'Suite'] as const;

export type RoomType = (typeof KNOWN_ROOM_TYPES)[number] | (string & {});

/** Variant 3b: independent operational maintenance status managed by staff. */
export type RoomOperationalStatus = 'active' | 'maintenance';

export interface BookedPeriod {
  checkIn: string;
  checkOut: string;
}

export const ROOM_AMENITY_KEYS = [
  'airConditioning',
  'tv',
  'balcony',
  'minibar',
  'privateBathroom',
  'workDesk',
  'safe',
  'hairdryer',
  'coffeeMaker',
  'soundproofing',
] as const;

export type RoomAmenityKey = (typeof ROOM_AMENITY_KEYS)[number];

export type RoomAmenities = Record<RoomAmenityKey, boolean>;

export interface Room {
  id: string;
  hotelId: string;
  /** Visible physical room number, e.g. "123". May differ from technical id. */
  roomNumber: string;
  roomType: RoomType;
  pricePerNight: number;
  capacity: number;
  areaSqm?: number;
  description?: string;
  images: MediaImage[];
  amenities: RoomAmenities;
  operationalStatus: RoomOperationalStatus;
  bookedPeriods: BookedPeriod[];
}
