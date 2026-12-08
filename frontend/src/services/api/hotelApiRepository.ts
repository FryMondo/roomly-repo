import { httpClient } from '@/api/httpClient';
import type { HotelRepository } from '@/services/contracts';
import type { Hotel, HotelCatalogItem, HotelsQueryParams, PaginatedResult, Room } from '@/types';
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
};
