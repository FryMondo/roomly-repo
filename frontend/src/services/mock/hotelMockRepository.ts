import { ApiError } from '@/api/apiError';
import { MOCK_HOTELS } from '@/data/mockHotels';
import { MOCK_ROOMS } from '@/data/mockRooms';
import type { HotelRepository } from '@/services/contracts';
import type { Hotel, HotelCatalogItem, HotelsQueryParams, PaginatedResult } from '@/types';
import { CATALOG_PAGE_SIZE, filterSortPaginateHotels } from '@/utils/catalogFilter';
import { applyMockRuntime } from './runtime';
import { sessionBookingsStore } from './sessionBookingsStore';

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

    const hydratedRooms = MOCK_ROOMS.map((room) => ({
      ...room,
      bookedPeriods: [
        ...room.bookedPeriods,
        ...sessionBookingsStore.getBookedPeriodsForRoom(room.id),
      ],
    }));

    return filterSortPaginateHotels(MOCK_HOTELS, hydratedRooms, params);
  },

  async getById(hotelId: string): Promise<Hotel> {
    await applyMockRuntime({ kind: 'read' });
    const hotel = MOCK_HOTELS.find((item) => item.id === hotelId);
    if (!hotel) {
      throw ApiError.fromStatus(404);
    }
    return hotel;
  },
};
