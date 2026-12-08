import { MOCK_ROOMS } from '@/data/mockRooms';
import type { Room, RoomOperationalStatus } from '@/types';
import { mockBookingsStore } from './mockBookingsStore';
import { readJson, removeKey, writeJson } from './storage';

export const MOCK_ROOMS_STORAGE_KEY = 'roomly_mock_rooms_v1';

function cloneRoom(room: Room): Room {
  return {
    ...room,
    images: room.images.map((img) => ({ ...img })),
    amenities: { ...room.amenities },
    bookedPeriods: room.bookedPeriods.map((period) => ({ ...period })),
  };
}

function buildSeedRooms(): Room[] {
  return MOCK_ROOMS.map(cloneRoom);
}

function readAll(): Room[] {
  if (typeof window === 'undefined') {
    return buildSeedRooms();
  }

  const raw = readJson<unknown>(MOCK_ROOMS_STORAGE_KEY, null);
  if (!Array.isArray(raw)) {
    const seeds = buildSeedRooms();
    writeJson(MOCK_ROOMS_STORAGE_KEY, seeds);
    return seeds;
  }

  return raw.filter(
    (item): item is Room =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as Room).id === 'string' &&
      typeof (item as Room).hotelId === 'string',
  );
}

function writeAll(rooms: Room[]): void {
  writeJson(MOCK_ROOMS_STORAGE_KEY, rooms);
}

export function hydrateRoomWithBookings(room: Room): Room {
  return {
    ...room,
    bookedPeriods: [
      ...room.bookedPeriods,
      ...mockBookingsStore.getBookedPeriodsForRoom(room.id),
    ],
  };
}

export const mockRoomsStore = {
  list(): Room[] {
    return readAll();
  },

  listByHotel(hotelId: string): Room[] {
    return readAll().filter((room) => room.hotelId === hotelId);
  },

  getById(roomId: string): Room | undefined {
    return readAll().find((room) => room.id === roomId);
  },

  findByHotelAndNumber(
    hotelId: string,
    roomNumber: string,
    excludeRoomId?: string,
  ): Room | undefined {
    const normalized = roomNumber.trim().toLowerCase();
    return readAll().find(
      (room) =>
        room.hotelId === hotelId &&
        room.id !== excludeRoomId &&
        room.roomNumber.trim().toLowerCase() === normalized,
    );
  },

  create(room: Room): Room {
    const all = readAll();
    all.push(cloneRoom(room));
    writeAll(all);
    return room;
  },

  update(roomId: string, patch: Partial<Room>): Room | undefined {
    const all = readAll();
    const index = all.findIndex((room) => room.id === roomId);
    if (index === -1) return undefined;
    const updated = cloneRoom({
      ...all[index],
      ...patch,
    });
    all[index] = updated;
    writeAll(all);
    return updated;
  },

  setOperationalStatus(roomId: string, status: RoomOperationalStatus): Room | undefined {
    return this.update(roomId, { operationalStatus: status });
  },

  clear(): void {
    removeKey(MOCK_ROOMS_STORAGE_KEY);
  },
};
