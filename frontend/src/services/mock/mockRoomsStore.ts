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

const SEED_PENDING_HOTEL_ROOMS: Room[] = [
  {
    id: 'room-901',
    hotelId: 'hotel-9',
    roomNumber: '101',
    roomType: 'Standard',
    pricePerNight: 1950,
    capacity: 2,
    areaSqm: 24,
    description:
      'Затишний стандартний номер із двоспальним ліжком, робочим столом і видом у тихий внутрішній дворик.',
    images: [
      {
        id: 'r901-1',
        url: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80',
        alt: 'Номер Standard №101 у Поділля Бутик Готель',
        order: 1,
        isCover: true,
      },
    ],
    amenities: {
      airConditioning: true,
      tv: true,
      balcony: false,
      minibar: false,
      privateBathroom: true,
      workDesk: true,
      safe: false,
      hairdryer: true,
      coffeeMaker: false,
      soundproofing: true,
    },
    operationalStatus: 'active',
    bookedPeriods: [],
  },
  {
    id: 'room-902',
    hotelId: 'hotel-9',
    roomNumber: '201',
    roomType: 'Deluxe',
    pricePerNight: 3100,
    capacity: 3,
    areaSqm: 34,
    description:
      'Просторий номер Deluxe із балконом на вул. Соборну, кавомашиною та зоною відпочинку.',
    images: [
      {
        id: 'r902-1',
        url: 'https://images.unsplash.com/photo-1590490360182-c33d577f5c24?auto=format&fit=crop&w=1200&q=80',
        alt: 'Номер Deluxe №201 у Поділля Бутик Готель',
        order: 1,
        isCover: true,
      },
    ],
    amenities: {
      airConditioning: true,
      tv: true,
      balcony: true,
      minibar: true,
      privateBathroom: true,
      workDesk: true,
      safe: true,
      hairdryer: true,
      coffeeMaker: true,
      soundproofing: true,
    },
    operationalStatus: 'active',
    bookedPeriods: [],
  },
];

function buildSeedRooms(): Room[] {
  return [...MOCK_ROOMS.map(cloneRoom), ...SEED_PENDING_HOTEL_ROOMS.map(cloneRoom)];
}

function readAll(): Room[] {
  if (typeof window === 'undefined') {
    return buildSeedRooms();
  }

  const seeds = buildSeedRooms();
  const raw = readJson<unknown>(MOCK_ROOMS_STORAGE_KEY, null);
  if (!Array.isArray(raw)) {
    writeJson(MOCK_ROOMS_STORAGE_KEY, seeds);
    return seeds;
  }

  const records = raw.filter(
    (item): item is Room =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as Room).id === 'string' &&
      typeof (item as Room).hotelId === 'string',
  );

  let changed = records.length !== raw.length;
  for (const seed of seeds) {
    if (!records.some((item) => item.id === seed.id)) {
      records.push(seed);
      changed = true;
    }
  }

  if (changed) {
    writeJson(MOCK_ROOMS_STORAGE_KEY, records);
  }

  return records;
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
