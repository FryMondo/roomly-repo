import { ApiError } from '@/api/apiError';
import type { HotelRepository } from '@/services/contracts';
import type {
  Hotel,
  HotelCatalogItem,
  HotelRatingSummary,
  HotelsQueryParams,
  PaginatedResult,
} from '@/types';
import { CATALOG_PAGE_SIZE, filterSortPaginateHotels } from '@/utils/catalogFilter';
import { mockHotelsStore } from './mockHotelsStore';
import { mockRatingsStore, withDynamicRating } from './mockRatingsStore';
import { hydrateRoomWithBookings, mockRoomsStore } from './mockRoomsStore';
import { getSessionUser } from './mockUsersStore';
import { applyMockRuntime } from './runtime';

export const hotelMockRepository: HotelRepository = {
  async listCatalog(params: HotelsQueryParams): Promise<PaginatedResult<HotelCatalogItem>> {
    const { forceEmpty } = await applyMockRuntime({ kind: 'read', allowEmpty: true });

    if (forceEmpty) {
      return {
        items: [],
        total: 0,
        page: 1,
        pageSize: params.pageSize ?? CATALOG_PAGE_SIZE,
        totalPages: 1,
      };
    }

    const hydratedHotels = mockHotelsStore.listApproved().map(withDynamicRating);
    const hydratedRooms = mockRoomsStore.list().map(hydrateRoomWithBookings);

    return filterSortPaginateHotels(hydratedHotels, hydratedRooms, params);
  },

  async getById(hotelId: string): Promise<Hotel> {
    await applyMockRuntime({ kind: 'read' });
    const hotel = mockHotelsStore.getById(hotelId);
    if (!hotel || (hotel.moderationStatus ?? 'approved') !== 'approved') {
      throw ApiError.fromStatus(404);
    }
    return withDynamicRating(hotel);
  },

  async rateHotel(hotelId: string, score: number): Promise<HotelRatingSummary> {
    await applyMockRuntime({ kind: 'write' });
    const user = getSessionUser();
    if (!user) {
      throw ApiError.fromStatus(401);
    }
    const hotel = mockHotelsStore.getById(hotelId);
    if (!hotel || (hotel.moderationStatus ?? 'approved') !== 'approved') {
      throw ApiError.fromStatus(404);
    }
    if (!Number.isInteger(score) || score < 1 || score > 5) {
      throw ApiError.fromStatus(400);
    }

    mockRatingsStore.upsert(hotelId, user.id, score);
    const updated = withDynamicRating(hotel);

    return {
      hotelId,
      rating: updated.rating,
      reviewsCount: updated.reviewsCount ?? 0,
      myScore: score,
    };
  },

  async getMyRating(hotelId: string): Promise<number | null> {
    await applyMockRuntime({ kind: 'read' });
    const user = getSessionUser();
    if (!user) {
      return null;
    }
    return mockRatingsStore.get(hotelId, user.id)?.score ?? null;
  },
};
