import { z } from 'zod';
import type { Dictionary } from '@/i18n';
import type { HotelAmenityKey, RoomAmenityKey } from '@/types';
import { isValidPhone, normalizePhone, TELEGRAM_PATTERN } from './phone';

const EMAIL_SCHEMA = z.string().email();

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const HOTEL_AMENITY_KEYS: readonly HotelAmenityKey[] = [
  'wifi',
  'parking',
  'restaurant',
  'pool',
  'gym',
  'spa',
  'breakfast',
  'reception24',
  'petFriendly',
  'airportShuttle',
] as const;

export const ROOM_AMENITY_KEYS: readonly RoomAmenityKey[] = [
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

export function createHotelFormSchema(dict: Dictionary) {
  const v = dict.cabinets.manager.hotelForm.validation;

  const amenitiesShape = HOTEL_AMENITY_KEYS.reduce(
    (acc, key) => {
      acc[key] = z.boolean();
      return acc;
    },
    {} as Record<HotelAmenityKey, z.ZodBoolean>,
  );

  return z.object({
    name: z.string().trim().min(2, v.nameRequired).max(120, v.nameRequired),
    city: z.string().trim().min(2, v.cityRequired).max(80, v.cityRequired),
    district: z.string().trim().max(80).optional().or(z.literal('')),
    street: z.string().trim().min(2, v.streetRequired).max(120, v.streetRequired),
    buildingNumber: z.string().trim().min(1, v.buildingRequired).max(20, v.buildingRequired),
    shortDescription: z
      .string()
      .trim()
      .min(10, v.shortDescLength)
      .max(320, v.shortDescLength),
    description: z
      .string()
      .trim()
      .min(20, v.descriptionLength)
      .max(4000, v.descriptionLength),
    phone: z
      .string()
      .trim()
      .refine((value) => value === '' || isValidPhone(normalizePhone(value)), v.phoneInvalid),
    email: z
      .string()
      .trim()
      .refine((value) => value === '' || EMAIL_SCHEMA.safeParse(value).success, v.emailInvalid),
    website: z
      .string()
      .trim()
      .refine((value) => value === '' || isValidHttpUrl(value), v.websiteInvalid),
    instagram: z.string().trim().max(80),
    telegram: z
      .string()
      .trim()
      .refine((value) => value === '' || TELEGRAM_PATTERN.test(value), v.telegramInvalid),
    amenities: z.object(amenitiesShape),
    images: z.array(
      z.object({
        url: z
          .string()
          .trim()
          .refine((value) => isValidHttpUrl(value), v.photoUrlInvalid),
        alt: z.string().trim().max(160).optional().or(z.literal('')),
      }),
    ),
  });
}

export function createRoomFormSchema(dict: Dictionary) {
  const v = dict.cabinets.manager.roomForm.validation;
  const photoValidation = dict.cabinets.manager.hotelForm.validation.photoUrlInvalid;

  const amenitiesShape = ROOM_AMENITY_KEYS.reduce(
    (acc, key) => {
      acc[key] = z.boolean();
      return acc;
    },
    {} as Record<RoomAmenityKey, z.ZodBoolean>,
  );

  return z.object({
    roomNumber: z.string().trim().min(1, v.roomNumberRequired).max(20, v.roomNumberRequired),
    roomType: z.string().trim().min(1, v.roomTypeRequired).max(40, v.roomTypeRequired),
    capacity: z.coerce
      .number()
      .int()
      .min(1, v.capacityRange)
      .max(12, v.capacityRange),
    areaSqm: z
      .union([z.literal(''), z.coerce.number().min(8, v.areaRange).max(500, v.areaRange)])
      .optional(),
    pricePerNight: z.coerce
      .number()
      .min(100, v.priceRange)
      .max(200000, v.priceRange),
    description: z.string().trim().max(1500, v.descriptionMax).optional().or(z.literal('')),
    operationalStatus: z.enum(['active', 'maintenance']),
    amenities: z.object(amenitiesShape),
    images: z.array(
      z.object({
        url: z
          .string()
          .trim()
          .refine((value) => isValidHttpUrl(value), photoValidation),
        alt: z.string().trim().max(160).optional().or(z.literal('')),
      }),
    ),
  });
}

export type HotelFormValues = z.infer<ReturnType<typeof createHotelFormSchema>>;
export type RoomFormValues = z.infer<ReturnType<typeof createRoomFormSchema>>;
