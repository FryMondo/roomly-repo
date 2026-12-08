import type { Hotel } from '@/types';
import { readJson, removeKey, writeJson } from './storage';

export const MOCK_RATINGS_STORAGE_KEY = 'roomly_mock_ratings_v1';

export interface MockHotelRating {
  hotelId: string;
  userId: string;
  score: number;
  createdAt: string;
  updatedAt: string;
}

function readAll(): MockHotelRating[] {
  const raw = readJson<unknown>(MOCK_RATINGS_STORAGE_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is MockHotelRating =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as MockHotelRating).hotelId === 'string' &&
      typeof (item as MockHotelRating).userId === 'string' &&
      typeof (item as MockHotelRating).score === 'number',
  );
}

function writeAll(ratings: MockHotelRating[]): void {
  writeJson(MOCK_RATINGS_STORAGE_KEY, ratings);
}

export const mockRatingsStore = {
  list(): MockHotelRating[] {
    return readAll();
  },

  listByHotel(hotelId: string): MockHotelRating[] {
    return readAll().filter((item) => item.hotelId === hotelId);
  },

  get(hotelId: string, userId: string): MockHotelRating | undefined {
    return readAll().find((item) => item.hotelId === hotelId && item.userId === userId);
  },

  upsert(hotelId: string, userId: string, score: number): MockHotelRating {
    const all = readAll();
    const now = new Date().toISOString();
    const index = all.findIndex((item) => item.hotelId === hotelId && item.userId === userId);

    if (index !== -1) {
      const updated: MockHotelRating = {
        ...all[index],
        score,
        updatedAt: now,
      };
      all[index] = updated;
      writeAll(all);
      return updated;
    }

    const created: MockHotelRating = {
      hotelId,
      userId,
      score,
      createdAt: now,
      updatedAt: now,
    };
    all.push(created);
    writeAll(all);
    return created;
  },

  clear(): void {
    removeKey(MOCK_RATINGS_STORAGE_KEY);
  },
};

/**
 * Hydrates a hotel with dynamic user ratings from localStorage on top of its seed aggregate.
 * Re-rating by the same user updates the sum without incrementing reviewsCount.
 */
export function withDynamicRating(hotel: Hotel): Hotel {
  const baseCount = hotel.rating !== undefined ? (hotel.reviewsCount ?? 1) : 0;
  const baseRating = hotel.rating ?? 0;
  const userRatings = mockRatingsStore.listByHotel(hotel.id);
  const totalCount = baseCount + userRatings.length;

  if (totalCount === 0) {
    return hotel;
  }

  const userSum = userRatings.reduce((acc, item) => acc + item.score, 0);
  const nextRating = Math.round(((baseRating * baseCount + userSum) / totalCount) * 100) / 100;

  return {
    ...hotel,
    rating: nextRating,
    reviewsCount: totalCount,
  };
}
