import type { HotelSignificantChanges, ModerationRequest, ModerationRequestType } from '@/types';
import { createUuid } from './mockUsersStore';
import { readJson, removeKey, writeJson } from './storage';

export const MOCK_MODERATION_STORAGE_KEY = 'roomly_mock_moderation_v1';

function readAll(): ModerationRequest[] {
  const raw = readJson<unknown>(MOCK_MODERATION_STORAGE_KEY, []);
  if (!Array.isArray(raw)) return [];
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
