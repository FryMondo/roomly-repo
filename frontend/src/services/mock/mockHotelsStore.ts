import { MOCK_HOTELS } from '@/data/mockHotels';
import { MOCK_MANAGERS } from '@/data/mockManagers';
import type { Hotel } from '@/types';
import { readJson, removeKey, writeJson } from './storage';

export const MOCK_HOTELS_STORAGE_KEY = 'roomly_mock_hotels_v1';

function resolveSeedManagerId(hotelId: string): string | undefined {
  const manager = MOCK_MANAGERS.find((item) => item.hotelIds.includes(hotelId));
  return manager?.id;
}

function cloneHotel(hotel: Hotel): Hotel {
  return {
    ...hotel,
    images: hotel.images.map((img) => ({ ...img })),
    amenities: { ...hotel.amenities },
    coordinates: hotel.coordinates ? { ...hotel.coordinates } : undefined,
    contacts: hotel.contacts ? { ...hotel.contacts } : undefined,
  };
}

function buildSeedHotels(): Hotel[] {
  return MOCK_HOTELS.map((hotel) => ({
    ...cloneHotel(hotel),
    managerId: hotel.managerId ?? resolveSeedManagerId(hotel.id),
    moderationStatus: hotel.moderationStatus ?? 'approved',
  }));
}

function readAll(): Hotel[] {
  if (typeof window === 'undefined') {
    return buildSeedHotels();
  }

  const raw = readJson<unknown>(MOCK_HOTELS_STORAGE_KEY, null);
  if (!Array.isArray(raw)) {
    const seeds = buildSeedHotels();
    writeJson(MOCK_HOTELS_STORAGE_KEY, seeds);
    return seeds;
  }

  return raw.filter(
    (item): item is Hotel =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as Hotel).id === 'string' &&
      typeof (item as Hotel).name === 'string',
  );
}

function writeAll(hotels: Hotel[]): void {
  writeJson(MOCK_HOTELS_STORAGE_KEY, hotels);
}

export const mockHotelsStore = {
  list(): Hotel[] {
    return readAll();
  },

  listApproved(): Hotel[] {
    return readAll().filter(
      (hotel) => (hotel.moderationStatus ?? 'approved') === 'approved',
    );
  },

  listByManager(managerId: string): Hotel[] {
    return readAll().filter((hotel) => hotel.managerId === managerId);
  },

  getById(hotelId: string): Hotel | undefined {
    return readAll().find((hotel) => hotel.id === hotelId);
  },

  create(hotel: Hotel): Hotel {
    const all = readAll();
    const next = [cloneHotel(hotel), ...all];
    writeAll(next);
    return hotel;
  },

  update(hotelId: string, patch: Partial<Hotel>): Hotel | undefined {
    const all = readAll();
    const index = all.findIndex((hotel) => hotel.id === hotelId);
    if (index === -1) return undefined;
    const updated: Hotel = cloneHotel({
      ...all[index],
      ...patch,
    });
    all[index] = updated;
    writeAll(all);
    return updated;
  },

  clear(): void {
    removeKey(MOCK_HOTELS_STORAGE_KEY);
  },
};
