import { ApiError } from '@/api/apiError';
import type { RoomRepository } from '@/services/contracts';
import type { Room } from '@/types';
import { mockHotelsStore } from './mockHotelsStore';
import { hydrateRoomWithBookings, mockRoomsStore } from './mockRoomsStore';
import { applyMockRuntime } from './runtime';

export const roomMockRepository: RoomRepository = {
  async listByHotel(hotelId: string): Promise<Room[]> {
    const { forceEmpty } = await applyMockRuntime({ kind: 'read', allowEmpty: true });
    const hotel = mockHotelsStore.getById(hotelId);
    if (!hotel || (hotel.moderationStatus ?? 'approved') !== 'approved') {
      throw ApiError.fromStatus(404);
    }
    if (forceEmpty) {
      return [];
    }
    return mockRoomsStore.listByHotel(hotelId).map(hydrateRoomWithBookings);
  },

  async getById(hotelId: string, roomId: string): Promise<Room> {
    await applyMockRuntime({ kind: 'read' });
    const hotel = mockHotelsStore.getById(hotelId);
    if (!hotel || (hotel.moderationStatus ?? 'approved') !== 'approved') {
      throw ApiError.fromStatus(404);
    }
    const room = mockRoomsStore.getById(roomId);
    if (!room || room.hotelId !== hotelId) {
      throw ApiError.fromStatus(404);
    }
    return hydrateRoomWithBookings(room);
  },
};
