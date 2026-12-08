import { ApiError } from '@/api/apiError';
import { MOCK_HOTELS } from '@/data/mockHotels';
import { MOCK_ROOMS } from '@/data/mockRooms';
import type { RoomRepository } from '@/services/contracts';
import type { Room } from '@/types';
import { applyMockRuntime } from './runtime';
import { sessionBookingsStore } from './sessionBookingsStore';

function hydrateRoom(room: Room): Room {
  return {
    ...room,
    bookedPeriods: [
      ...room.bookedPeriods,
      ...sessionBookingsStore.getBookedPeriodsForRoom(room.id),
    ],
  };
}

export const roomMockRepository: RoomRepository = {
  async listByHotel(hotelId: string): Promise<Room[]> {
    const { forceEmpty } = await applyMockRuntime({ kind: 'read', allowEmpty: true });
    const hotelExists = MOCK_HOTELS.some((hotel) => hotel.id === hotelId);
    if (!hotelExists) {
      throw ApiError.fromStatus(404);
    }
    if (forceEmpty) {
      return [];
    }
    return MOCK_ROOMS.filter((room) => room.hotelId === hotelId).map(hydrateRoom);
  },

  async getById(hotelId: string, roomId: string): Promise<Room> {
    await applyMockRuntime({ kind: 'read' });
    const room = MOCK_ROOMS.find(
      (item) => item.hotelId === hotelId && item.id === roomId,
    );
    if (!room) {
      throw ApiError.fromStatus(404);
    }
    return hydrateRoom(room);
  },
};
