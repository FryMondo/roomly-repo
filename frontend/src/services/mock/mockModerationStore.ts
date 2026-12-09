import type { HotelSignificantChanges, ModerationRequest, ModerationRequestType } from '@/types';
import { createUuid } from './mockUsersStore';
import { readJson, removeKey, writeJson } from './storage';

export const MOCK_MODERATION_STORAGE_KEY = 'roomly_mock_moderation_v1';

function buildSeedModerationRequests(): ModerationRequest[] {
  return [
    {
      id: 'seed-mod-new-1',
      hotelId: 'hotel-9',
      hotelName: 'Поділля Бутик Готель',
      managerId: '22222222-2222-4222-8222-222222222222',
      type: 'new_hotel',
      status: 'pending',
      submittedAt: '2026-10-06T09:15:00.000Z',
    },
    {
      id: 'seed-mod-upd-1',
      hotelId: 'hotel-2',
      hotelName: 'Гранд Готель Львів Резиденс',
      managerId: '22222222-2222-4222-8222-222222222222',
      type: 'hotel_update',
      status: 'pending',
      proposedChanges: {
        name: 'Гранд Готель Львів Резиденс',
        buildingNumber: '13А',
        address: 'м. Львів, вул. Проспект Свободи, буд. 13А',
        shortDescription:
          'Оновлений історичний готель біля Оперного театру з панорамним СПА-комплексом, авторським рестораном та консьєрж-сервісом 24/7.',
        description:
          'Гранд Готель Львів Резиденс розташований у серці історичного центру на проспекті Свободи. Після оновлення 2026 року готель поєднує автентичну архітектуру XIX століття з сучасним рівнем комфорту.\n\nДо послуг гостей панорамний СПА-комплекс із критим басейном, ресторан сучасної галицької кухні, бізнес-лаунж і цілодобовий консьєрж-сервіс.',
      },
      submittedAt: '2026-10-06T11:40:00.000Z',
    },
  ];
}

function readAll(): ModerationRequest[] {
  if (typeof window === 'undefined') {
    return buildSeedModerationRequests();
  }

  const raw = readJson<unknown>(MOCK_MODERATION_STORAGE_KEY, null);
  if (!Array.isArray(raw)) {
    const seeds = buildSeedModerationRequests();
    writeJson(MOCK_MODERATION_STORAGE_KEY, seeds);
    return seeds;
  }

  return raw.filter(
    (item): item is ModerationRequest =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as ModerationRequest).id === 'string' &&
      typeof (item as ModerationRequest).hotelId === 'string',
  );
}

function writeAll(requests: ModerationRequest[]): void {
  writeJson(MOCK_MODERATION_STORAGE_KEY, requests);
}

export const mockModerationStore = {
  list(): ModerationRequest[] {
    return readAll();
  },

  getById(requestId: string): ModerationRequest | undefined {
    return readAll().find((req) => req.id === requestId);
  },

  update(
    requestId: string,
    patch: Partial<ModerationRequest>,
  ): ModerationRequest | undefined {
    const all = readAll();
    const index = all.findIndex((req) => req.id === requestId);
    if (index === -1) return undefined;
    const updated: ModerationRequest = {
      ...all[index],
      ...patch,
    };
    all[index] = updated;
    writeAll(all);
    return updated;
  },

  listByManager(managerId: string): ModerationRequest[] {
    return readAll().filter((req) => req.managerId === managerId);
  },

  listByHotel(hotelId: string): ModerationRequest[] {
    return readAll().filter((req) => req.hotelId === hotelId);
  },

  getPendingByHotel(
    hotelId: string,
    type?: ModerationRequestType,
  ): ModerationRequest | undefined {
    return readAll().find(
      (req) =>
        req.hotelId === hotelId &&
        req.status === 'pending' &&
        (type === undefined || req.type === type),
    );
  },

  getLatestByHotel(hotelId: string): ModerationRequest | undefined {
    const items = readAll()
      .filter((req) => req.hotelId === hotelId)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    return items[0];
  },

  create(request: ModerationRequest): ModerationRequest {
    const all = readAll();
    writeAll([request, ...all]);
    return request;
  },

  upsertHotelUpdate(params: {
    hotelId: string;
    hotelName: string;
    managerId: string;
    proposedChanges: HotelSignificantChanges;
  }): ModerationRequest {
    const all = readAll();
    const now = new Date().toISOString();
    const existingIndex = all.findIndex(
      (req) =>
        req.hotelId === params.hotelId &&
        req.type === 'hotel_update' &&
        req.status === 'pending',
    );

    if (existingIndex !== -1) {
      const updated: ModerationRequest = {
        ...all[existingIndex],
        hotelName: params.hotelName,
        proposedChanges: params.proposedChanges,
        submittedAt: now,
      };
      all[existingIndex] = updated;
      writeAll(all);
      return updated;
    }

    const created: ModerationRequest = {
      id: `mod-${createUuid().slice(0, 8)}`,
      hotelId: params.hotelId,
      hotelName: params.hotelName,
      managerId: params.managerId,
      type: 'hotel_update',
      status: 'pending',
      proposedChanges: params.proposedChanges,
      submittedAt: now,
    };
    writeAll([created, ...all]);
    return created;
  },

  syncPendingNewHotelName(hotelId: string, hotelName: string): void {
    const all = readAll();
    let changed = false;
    const next = all.map((req) => {
      if (req.hotelId === hotelId && req.type === 'new_hotel' && req.status === 'pending') {
        changed = true;
        return { ...req, hotelName };
      }
      return req;
    });
    if (changed) {
      writeAll(next);
    }
  },

  clear(): void {
    removeKey(MOCK_MODERATION_STORAGE_KEY);
  },
};
