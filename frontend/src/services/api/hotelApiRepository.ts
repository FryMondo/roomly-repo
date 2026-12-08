import { isApiError } from '@/api/apiError';
import { httpClient } from '@/api/httpClient';
import type { HotelRepository } from '@/services/contracts';
import type {
  Hotel,
  HotelCatalogItem,
  HotelRatingSummary,
  HotelsQueryParams,
  PaginatedResult,
  Room,
} from '@/types';
import { filterSortPaginateHotels } from '@/utils/catalogFilter';
import type { GatewayHotelResponseDto, GatewayRoomResponseDto } from './dto';
import { mapHotelDto, mapRoomDto } from './mappers';

export const hotelApiRepository: HotelRepository = {
  async listCatalog(params: HotelsQueryParams): Promise<PaginatedResult<HotelCatalogItem>> {
    const hotelDtos = await httpClient.get<GatewayHotelResponseDto[]>('/hotels');
    const hotels = hotelDtos.map(mapHotelDto);

    // Gateway GET /hotels currently returns basic fields without rooms/filters/pagination.
    const roomsNested = await Promise.all(
      hotels.map(async (hotel) => {
        try {
          const roomDtos = await httpClient.get<GatewayRoomResponseDto[]>(
            `/hotels/${hotel.id}/rooms`,
          );
          return roomDtos.map(mapRoomDto);
        } catch {
          return [] as Room[];
        }
      }),
    );

    const allRooms = roomsNested.flat();
    return filterSortPaginateHotels(hotels, allRooms, params);
  },

  async getById(hotelId: string): Promise<Hotel> {
    const dto = await httpClient.get<GatewayHotelResponseDto>(`/hotels/${hotelId}`);
    return mapHotelDto(dto);
  },

  async rateHotel(hotelId: string, score: number): Promise<HotelRatingSummary> {
    // Phase 6 stub: Gateway cfd773d does not yet expose POST /hotels/:hotelId/ratings.
    return httpClient.post<HotelRatingSummary>(`/hotels/${hotelId}/ratings`, { score });
  },

  async getMyRating(hotelId: string): Promise<number | null> {
    // Phase 6 stub: Gateway cfd773d does not yet expose GET /hotels/:hotelId/ratings/me.
    try {
      const response = await httpClient.get<{ score: number }>(`/hotels/${hotelId}/ratings/me`);
      return response.score;
    } catch (error) {
      if (isApiError(error) && (error.status === 401 || error.status === 404)) {
        return null;
      }
      throw error;
    }
  },
};
