import { httpClient } from '@/api/httpClient';
import type { RoomRepository } from '@/services/contracts';
import type { Room } from '@/types';
import type { GatewayRoomResponseDto } from './dto';
import { mapRoomDto } from './mappers';

export const roomApiRepository: RoomRepository = {
  async listByHotel(hotelId: string): Promise<Room[]> {
    const dtos = await httpClient.get<GatewayRoomResponseDto[]>(`/hotels/${hotelId}/rooms`);
    return dtos.map(mapRoomDto);
  },

  async getById(hotelId: string, roomId: string): Promise<Room> {
    const dto = await httpClient.get<GatewayRoomResponseDto>(
      `/hotels/${hotelId}/rooms/${roomId}`,
    );
    return mapRoomDto(dto);
  },
};
