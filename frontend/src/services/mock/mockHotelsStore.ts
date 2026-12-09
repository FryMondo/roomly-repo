import { MOCK_HOTELS } from '@/data/mockHotels';
import { MOCK_MANAGERS } from '@/data/mockManagers';
import type { Hotel } from '@/types';
import { readJson, removeKey, writeJson } from './storage';

export const MOCK_HOTELS_STORAGE_KEY = 'roomly_mock_hotels_v1';

function resolveSeedManagerId(hotelId: string): string | undefined {
  const manager = MOCK_MANAGERS.find((item) => item.hotelIds.includes(hotelId));
  return manager?.id;
}

function cloneHotel(hotel: Hotel): Hotel {
  return {
    ...hotel,
    images: hotel.images.map((img) => ({ ...img })),
    amenities: { ...hotel.amenities },
    coordinates: hotel.coordinates ? { ...hotel.coordinates } : undefined,
    contacts: hotel.contacts ? { ...hotel.contacts } : undefined,
  };
}

const SEED_PENDING_HOTELS: Hotel[] = [
  {
    id: 'hotel-9',
    name: 'Поділля Бутик Готель',
    city: 'Вінниця',
    district: 'Центральний',
    street: 'Соборна',
    buildingNumber: '28',
    address: 'м. Вінниця, вул. Соборна, буд. 28',
    shortDescription:
      'Камерний бутик-готель у серці Вінниці поруч зі світломузичним фонтаном, авторською кав’ярнею та затишним двориком.',
    description:
      'Поділля Бутик Готель розташовано в історичній будівлі на центральній вулиці Соборній. Інтер’єри поєднують натуральне дерево, теплі текстури та сучасну звукоізоляцію.\n\nДля гостей працюють цілодобова рецепція, власна парковка у внутрішньому дворі та сніданки з локальних продуктів.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1200&q=80',
    images: [
      {
        id: 'h9-img-1',
        url: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1200&q=80',
        alt: 'Фасад Поділля Бутик Готель у Вінниці',
        order: 1,
        isCover: true,
      },
      {
        id: 'h9-img-2',
        url: 'https://images.unsplash.com/photo-1590490360182-c33d577f5c24?auto=format&fit=crop&w=1200&q=80',
        alt: 'Лобі та зона відпочинку Поділля Бутик Готель',
        order: 2,
      },
    ],
    amenities: {
      wifi: true,
      parking: true,
      restaurant: true,
      pool: false,
      gym: false,
      spa: false,
      breakfast: true,
      reception24: true,
      petFriendly: false,
      airportShuttle: false,
    },
    coordinates: { lat: 49.2331, lng: 28.4682 },
    contacts: {
      phone: '+380 43 250 14 20',
      email: 'desk@podillia-boutique.example.ua',
      instagram: '@podillia_boutique',
    },
    managerId: '22222222-2222-4222-8222-222222222222',
    moderationStatus: 'pending_moderation',
    createdAt: '2026-10-06T09:15:00.000Z',
  },
];

function buildSeedHotels(): Hotel[] {
  const baseHotels = MOCK_HOTELS.map((hotel) => ({
    ...cloneHotel(hotel),
    managerId: hotel.managerId ?? resolveSeedManagerId(hotel.id),
    moderationStatus: hotel.moderationStatus ?? 'approved',
  }));
  return [...baseHotels, ...SEED_PENDING_HOTELS.map(cloneHotel)];
}

function readAll(): Hotel[] {
  if (typeof window === 'undefined') {
    return buildSeedHotels();
  }

  const seeds = buildSeedHotels();
  const raw = readJson<unknown>(MOCK_HOTELS_STORAGE_KEY, null);
  if (!Array.isArray(raw)) {
    writeJson(MOCK_HOTELS_STORAGE_KEY, seeds);
    return seeds;
  }

  const records = raw.filter(
    (item): item is Hotel =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as Hotel).id === 'string' &&
      typeof (item as Hotel).name === 'string',
  );

  let changed = records.length !== raw.length;
  for (const seed of seeds) {
    if (!records.some((item) => item.id === seed.id)) {
      records.push(seed);
      changed = true;
    }
  }

  if (changed) {
    writeJson(MOCK_HOTELS_STORAGE_KEY, records);
  }

  return records;
}

function writeAll(hotels: Hotel[]): void {
  writeJson(MOCK_HOTELS_STORAGE_KEY, hotels);
}

export const mockHotelsStore = {
  list(): Hotel[] {
    return readAll();
  },

  listApproved(): Hotel[] {
    return readAll().filter(
      (hotel) => (hotel.moderationStatus ?? 'approved') === 'approved',
    );
  },

  listByManager(managerId: string): Hotel[] {
    return readAll().filter((hotel) => hotel.managerId === managerId);
  },

  getById(hotelId: string): Hotel | undefined {
    return readAll().find((hotel) => hotel.id === hotelId);
  },

  create(hotel: Hotel): Hotel {
    const all = readAll();
    const next = [cloneHotel(hotel), ...all];
    writeAll(next);
    return hotel;
  },

  update(hotelId: string, patch: Partial<Hotel>): Hotel | undefined {
    const all = readAll();
    const index = all.findIndex((hotel) => hotel.id === hotelId);
    if (index === -1) return undefined;
    const updated: Hotel = cloneHotel({
      ...all[index],
      ...patch,
    });
    all[index] = updated;
    writeAll(all);
    return updated;
  },

  clear(): void {
    removeKey(MOCK_HOTELS_STORAGE_KEY);
  },
};
