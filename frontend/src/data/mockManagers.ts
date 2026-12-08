import type { Locale } from '@/i18n';

export interface DemoManager {
  id: string;
  fullName: string;
  fullNameEn: string;
  email: string;
  phone: string;
  hotelIds: string[];
  status: 'active';
}

export const MOCK_MANAGERS: DemoManager[] = [
  {
    id: '22222222-2222-4222-8222-222222222222',
    fullName: 'Тарас Мельник',
    fullNameEn: 'Taras Melnyk',
    email: 'manager@roomly.local',
    phone: '+380 50 765 43 21',
    hotelIds: ['hotel-1', 'hotel-2'],
    status: 'active',
  },
  {
    id: '44444444-4444-4444-8444-444444444444',
    fullName: 'Наталія Бондар',
    fullNameEn: 'Nataliia Bondar',
    email: 'nataliia.bondar@roomly.local',
    phone: '+380 67 412 88 90',
    hotelIds: ['hotel-3', 'hotel-4', 'hotel-5'],
    status: 'active',
  },
  {
    id: '55555555-5555-4555-8555-555555555555',
    fullName: 'Олексій Гнатюк',
    fullNameEn: 'Oleksii Hnatiuk',
    email: 'oleksii.hnatiuk@roomly.local',
    phone: '+380 93 205 14 77',
    hotelIds: ['hotel-6', 'hotel-7', 'hotel-8'],
    status: 'active',
  },
];

export function getMockManagerById(managerId: string | undefined): DemoManager | undefined {
  if (!managerId) return undefined;
  return MOCK_MANAGERS.find((manager) => manager.id === managerId);
}

export function getManagerDisplayName(manager: DemoManager, locale: Locale): string {
  return locale === 'en' ? manager.fullNameEn : manager.fullName;
}
