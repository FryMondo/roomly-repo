import { describe, expect, it, vi } from 'vitest';
import type { CreateHotelInput } from '@/types';
import { adminMockRepository } from '@/services/mock/adminMockRepository';
import { switchMockDemoRole } from '@/services/mock/authMockRepository';
import { hotelMockRepository } from '@/services/mock/hotelMockRepository';
import { managerMockRepository } from '@/services/mock/managerMockRepository';
import * as mockUsersStore from '@/services/mock/mockUsersStore';

vi.mock('@/services/mock/mockUsersStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/mock/mockUsersStore')>();
  return {
    ...actual,
    getSessionUser: vi.fn(() => actual.getSessionUser()),
  };
});

const MANAGER_DEMO = mockUsersStore.DEMO_ACCOUNTS.find((a) => a.role === 'HOTEL_STAFF')!;
const ADMIN_DEMO = mockUsersStore.DEMO_ACCOUNTS.find((a) => a.role === 'ADMIN')!;
const CLIENT_DEMO = mockUsersStore.DEMO_ACCOUNTS.find((a) => a.role === 'CLIENT')!;

const BASE_HOTEL_INPUT: CreateHotelInput = {
  name: 'Тестовий Готель Полтава',
  city: 'Полтава',
  street: 'Соборності',
  buildingNumber: '15',
  shortDescription: 'Затишний бутик-готель у центрі Полтави.',
  description: 'Повний опис нового готелю для тестування модерації та публікації у каталозі.',
  amenities: {
    wifi: true,
    parking: true,
    restaurant: false,
    pool: false,
    gym: false,
    spa: false,
    breakfast: true,
    reception24: true,
    petFriendly: false,
    airportShuttle: false,
  },
  images: [{ url: 'https://example.com/hotel.jpg', alt: 'Фасад готелю' }],
};

describe('managerMockRepository and adminMockRepository workflows', () => {
  it('keeps newly created hotel pending and hidden from catalog until approved by admin', async () => {
    switchMockDemoRole('HOTEL_STAFF');
    const created = await managerMockRepository.createHotel(MANAGER_DEMO.id, BASE_HOTEL_INPUT);

    expect(created.moderationStatus).toBe('pending_moderation');

    // Hidden from public catalog and public details while pending
    const catalogBefore = await hotelMockRepository.listCatalog({ pageSize: 50 });
    expect(catalogBefore.items.some((item) => item.hotel.id === created.id)).toBe(false);
    await expect(hotelMockRepository.getById(created.id)).rejects.toMatchObject({ status: 404 });

    // Admin finds the pending moderation request and approves it
    switchMockDemoRole('ADMIN');
    const requests = await adminMockRepository.listModerationRequests({
      status: 'pending',
      type: 'new_hotel',
    });
    const reqItem = requests.find((item) => item.request.hotelId === created.id);
    expect(reqItem).toBeDefined();

    const approved = await adminMockRepository.approveModerationRequest(
      reqItem!.request.id,
      'Перевірено та схвалено',
    );
    expect(approved.request.status).toBe('approved');
    expect(approved.hotel.moderationStatus).toBe('approved');

    // Now visible in public catalog
    const catalogAfter = await hotelMockRepository.listCatalog({ pageSize: 50 });
    expect(catalogAfter.items.some((item) => item.hotel.id === created.id)).toBe(true);
  });

  it('queues significant hotel_update for moderation and preserves approved hotel when rejected with comment', async () => {
    switchMockDemoRole('HOTEL_STAFF');
    const before = await managerMockRepository.getManagerHotel(MANAGER_DEMO.id, 'hotel-1');
    const originalName = before.hotel.name;

    const updateResult = await managerMockRepository.updateHotel(MANAGER_DEMO.id, 'hotel-1', {
      name: 'SmartHouse Київ Оновлена Назва',
      city: before.hotel.city,
      district: before.hotel.district,
      street: before.hotel.street,
      buildingNumber: before.hotel.buildingNumber,
      shortDescription: before.hotel.shortDescription,
      description: before.hotel.description,
      contacts: before.hotel.contacts,
      amenities: before.hotel.amenities,
      images: before.hotel.images.map((img) => ({ url: img.url, alt: img.alt })),
    });

    expect(updateResult.sentToModeration).toBe(true);
    expect(updateResult.moderationRequest?.type).toBe('hotel_update');
    expect(updateResult.moderationRequest?.status).toBe('pending');
    expect((await hotelMockRepository.getById('hotel-1')).name).toBe(originalName);

    // Admin rejection requires a comment of at least 5 characters
    switchMockDemoRole('ADMIN');
    const requestId = updateResult.moderationRequest!.id;
    await expect(
      adminMockRepository.rejectModerationRequest(requestId, 'ні'),
    ).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' });

    const rejected = await adminMockRepository.rejectModerationRequest(
      requestId,
      'Назва не відповідає вимогам каталогу',
    );
    expect(rejected.request.status).toBe('rejected');
    expect(rejected.request.comment).toBe('Назва не відповідає вимогам каталогу');
    expect((await hotelMockRepository.getById('hotel-1')).name).toBe(originalName);
  });

  it('blocks admin self role change with 403 SELF_ROLE_CHANGE_FORBIDDEN', async () => {
    switchMockDemoRole('ADMIN');

    await expect(
      adminMockRepository.updateUserRole(ADMIN_DEMO.id, 'CLIENT'),
    ).rejects.toMatchObject({
      status: 403,
      code: 'SELF_ROLE_CHANGE_FORBIDDEN',
    });
  });

  it('blocks admin self blocking with 403 SELF_BLOCK_FORBIDDEN', async () => {
    switchMockDemoRole('ADMIN');

    await expect(adminMockRepository.toggleUserBlocked(ADMIN_DEMO.id, true)).rejects.toMatchObject({
      status: 403,
      code: 'SELF_BLOCK_FORBIDDEN',
    });
  });

  it('allows demoting/blocking a second admin but enforces 409 LAST_ADMIN_REQUIRED when only one active admin remains', async () => {
    switchMockDemoRole('ADMIN');

    // Promote client to second ADMIN -> now 2 active admins exist, so demotion is allowed
    const promoted = await adminMockRepository.updateUserRole(CLIENT_DEMO.id, 'ADMIN');
    expect(promoted.role).toBe('ADMIN');
    const demoted = await adminMockRepository.updateUserRole(CLIENT_DEMO.id, 'CLIENT');
    expect(demoted.role).toBe('CLIENT');

    // Simulate a distinct system-admin actor when only 1 active admin (ADMIN_DEMO) remains in store
    const systemActor = {
      ...mockUsersStore.toPublicUser(mockUsersStore.findById(ADMIN_DEMO.id)!),
      id: '00000000-0000-4000-8000-000000000000',
    };

    vi.mocked(mockUsersStore.getSessionUser).mockReturnValueOnce(systemActor);
    await expect(
      adminMockRepository.updateUserRole(ADMIN_DEMO.id, 'HOTEL_STAFF'),
    ).rejects.toMatchObject({
      status: 409,
      code: 'LAST_ADMIN_REQUIRED',
    });

    vi.mocked(mockUsersStore.getSessionUser).mockReturnValueOnce(systemActor);
    await expect(adminMockRepository.toggleUserBlocked(ADMIN_DEMO.id, true)).rejects.toMatchObject({
      status: 409,
      code: 'LAST_ADMIN_REQUIRED',
    });
  });
});
