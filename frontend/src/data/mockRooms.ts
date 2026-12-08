import type { Room, RoomAmenities } from '@/types';
import { createEditorialSceneUrl } from './mockImages';

const DEFAULT_ROOM_AMENITIES: RoomAmenities = {
  airConditioning: false,
  tv: false,
  balcony: false,
  minibar: false,
  privateBathroom: false,
  workDesk: false,
  safe: false,
  hairdryer: false,
  coffeeMaker: false,
  soundproofing: false,
};

function makeRoomAmenities(enabled: (keyof RoomAmenities)[]): RoomAmenities {
  const result: RoomAmenities = { ...DEFAULT_ROOM_AMENITIES };
  for (const key of enabled) {
    result[key] = true;
  }
  return result;
}

function addDaysIso(baseDate: Date, offsetDays: number): string {
  const copy = new Date(
    Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), baseDate.getUTCDate() + offsetDays),
  );
  return copy.toISOString().slice(0, 10);
}

const NOW = new Date();

function makeRoomPhoto(title: string, subtitle: string, accent: string, bgStart: string) {
  return createEditorialSceneUrl({
    title,
    subtitle,
    accent,
    bgStart,
    bgEnd: '#0f172a',
  });
}

export const MOCK_ROOMS: Room[] = [
  // Hotel 1: SmartHouse Київ (7 rooms -> tests 6/page pagination on RoomsPage + bookedPeriods + maintenance)
  {
    id: 'room-101',
    hotelId: 'hotel-1',
    roomNumber: '101',
    roomType: 'Standard',
    pricePerNight: 1850,
    capacity: 2,
    areaSqm: 22,
    description:
      'Світлий стандартний номер із двоспальним ліжком, робочим місцем біля вікна та окремою душовою кабіною.',
    images: [
      {
        id: 'r101-1',
        url: makeRoomPhoto('Standard — №101', 'Двоспальне ліжко та робоча зона', '#2dd4bf', '#115e59'),
        alt: 'Номер Standard №101 у SmartHouse Київ',
        order: 1,
        isCover: true,
      },
      {
        id: 'r101-2',
        url: makeRoomPhoto('Standard — №101', 'Сучасна ванна кімната', '#38bdf8', '#0f3d5e'),
        alt: 'Ванна кімната номера №101',
        order: 2,
      },
    ],
    amenities: makeRoomAmenities([
      'airConditioning',
      'tv',
      'privateBathroom',
      'workDesk',
      'hairdryer',
      'soundproofing',
    ]),
    operationalStatus: 'active',
    bookedPeriods: [],
  },
  {
    id: 'room-102',
    hotelId: 'hotel-1',
    roomNumber: '123',
    roomType: 'Deluxe',
    pricePerNight: 2750,
    capacity: 3,
    areaSqm: 32,
    description:
      'Просторий номер Deluxe із панорамним вікном, ортопедичним матрацом king-size, розкладним кріслом та кавомашиною.',
    images: [
      {
        id: 'r123-1',
        url: makeRoomPhoto('Deluxe — №123', 'Панорамне вікно та king-size ліжко', '#f59e0b', '#134e4a'),
        alt: 'Номер Deluxe №123',
        order: 1,
        isCover: true,
      },
      {
        id: 'r123-2',
        url: makeRoomPhoto('Deluxe — №123', 'Лаунж-крісло і робочий стіл', '#2dd4bf', '#1e293b'),
        alt: 'Робоча та лаунж-зона в номері Deluxe №123',
        order: 2,
      },
      {
        id: 'r123-3',
        url: makeRoomPhoto('Deluxe — №123', 'Балкон із видом на Хрещатик', '#38bdf8', '#0f3d5e'),
        alt: 'Вид з балкона номера №123',
        order: 3,
      },
    ],
    amenities: makeRoomAmenities([
      'airConditioning',
      'tv',
      'balcony',
      'minibar',
      'privateBathroom',
      'workDesk',
      'safe',
      'coffeeMaker',
      'soundproofing',
    ]),
    operationalStatus: 'active',
    bookedPeriods: [
      { checkIn: addDaysIso(NOW, 2), checkOut: addDaysIso(NOW, 5) },
      { checkIn: addDaysIso(NOW, 14), checkOut: addDaysIso(NOW, 18) },
    ],
  },
  {
    id: 'room-103',
    hotelId: 'hotel-1',
    roomNumber: '204',
    roomType: 'Family',
    pricePerNight: 3600,
    capacity: 4,
    areaSqm: 44,
    description:
      'Двокімнатний сімейний номер із окремою спальнею та вітальнею для комфортного проживання до чотирьох гостей.',
    images: [
      {
        id: 'r204-1',
        url: makeRoomPhoto('Family — №204', 'Двокімнатний сімейний номер', '#34d399', '#14532d'),
        alt: 'Сімейний номер №204',
        order: 1,
        isCover: true,
      },
    ],
    amenities: makeRoomAmenities([
      'airConditioning',
      'tv',
      'balcony',
      'privateBathroom',
      'safe',
      'hairdryer',
      'coffeeMaker',
      'soundproofing',
    ]),
    operationalStatus: 'active',
    bookedPeriods: [{ checkIn: addDaysIso(NOW, 8), checkOut: addDaysIso(NOW, 11) }],
  },
  {
    id: 'room-104',
    hotelId: 'hotel-1',
    roomNumber: '305',
    roomType: 'Suite',
    pricePerNight: 5200,
    capacity: 2,
    areaSqm: 56,
    description:
      'Представницький люкс на верхньому поверсі з окремою вітальнею, ванною та панорамою центру Києва.',
    images: [
      {
        id: 'r305-1',
        url: makeRoomPhoto('Suite — №305', 'Люкс із панорамною вітальнею', '#fbbf24', '#3f2e1f'),
        alt: 'Люкс №305',
        order: 1,
        isCover: true,
      },
      {
        id: 'r305-2',
        url: makeRoomPhoto('Suite — №305', 'Спальня представницького класу', '#f59e0b', '#1e293b'),
        alt: 'Спальня люкса №305',
        order: 2,
      },
    ],
    amenities: makeRoomAmenities([
      'airConditioning',
      'tv',
      'balcony',
      'minibar',
      'privateBathroom',
      'workDesk',
      'safe',
      'hairdryer',
      'coffeeMaker',
      'soundproofing',
    ]),
    operationalStatus: 'active',
    bookedPeriods: [],
  },
  {
    id: 'room-105',
    hotelId: 'hotel-1',
    roomNumber: '112',
    roomType: 'Standard',
    pricePerNight: 1650,
    capacity: 1,
    areaSqm: 18,
    description: 'Компактний одноосібний номер для коротких відряджень.',
    images: [],
    amenities: makeRoomAmenities(['airConditioning', 'privateBathroom', 'workDesk']),
    operationalStatus: 'maintenance',
    bookedPeriods: [],
  },
  {
    id: 'room-106',
    hotelId: 'hotel-1',
    roomNumber: '218',
    roomType: 'Deluxe',
    pricePerNight: 2950,
    capacity: 2,
    areaSqm: 30,
    description: 'Світлий Deluxe у двір із максимальною тишею та кавовою станцією.',
    images: [
      {
        id: 'r218-1',
        url: makeRoomPhoto('Deluxe — №218', 'Тихий номер з видом у двір', '#2dd4bf', '#134e4a'),
        alt: 'Номер Deluxe №218',
        order: 1,
        isCover: true,
      },
    ],
    amenities: makeRoomAmenities([
      'airConditioning',
      'tv',
      'privateBathroom',
      'coffeeMaker',
      'soundproofing',
    ]),
    operationalStatus: 'active',
    bookedPeriods: [],
  },
  {
    id: 'room-107',
    hotelId: 'hotel-1',
    roomNumber: '220',
    roomType: 'Family',
    pricePerNight: 3900,
    capacity: 4,
    areaSqm: 46,
    description: 'Розширений сімейний номер із додатковою обідньою зоною.',
    images: [
      {
        id: 'r220-1',
        url: makeRoomPhoto('Family — №220', 'Простора кімната для родини', '#34d399', '#0f766e'),
        alt: 'Номер Family №220',
        order: 1,
        isCover: true,
      },
    ],
    amenities: makeRoomAmenities(['airConditioning', 'tv', 'balcony', 'privateBathroom', 'safe']),
    operationalStatus: 'active',
    bookedPeriods: [],
  },

  // Hotel 2: Гранд Готель Львів
  {
    id: 'room-201',
    hotelId: 'hotel-2',
    roomNumber: '12',
    roomType: 'Standard',
    pricePerNight: 2300,
    capacity: 2,
    areaSqm: 24,
    description: 'Класичний номер із високими стелями та виглядом на тихий дворик.',
    images: [
      {
        id: 'r201-1',
        url: makeRoomPhoto('Standard — №12', 'Класичний львівський інтер’єр', '#fbbf24', '#3f2e1f'),
        alt: 'Номер №12 у Гранд Готелі Львів',
        order: 1,
        isCover: true,
      },
    ],
    amenities: makeRoomAmenities(['airConditioning', 'tv', 'privateBathroom', 'hairdryer']),
    operationalStatus: 'active',
    bookedPeriods: [{ checkIn: addDaysIso(NOW, 4), checkOut: addDaysIso(NOW, 7) }],
  },
  {
    id: 'room-202',
    hotelId: 'hotel-2',
    roomNumber: '24',
    roomType: 'Suite',
    pricePerNight: 5900,
    capacity: 3,
    areaSqm: 62,
    description: 'Королівський люкс із балконом на проспект Свободи та окремою зоною відпочинку.',
    images: [
      {
        id: 'r202-1',
        url: makeRoomPhoto('Suite — №24', 'Панорамний люкс на проспект Свободи', '#fbbf24', '#431407'),
        alt: 'Люкс №24 у Гранд Готелі Львів',
        order: 1,
        isCover: true,
      },
    ],
    amenities: makeRoomAmenities([
      'airConditioning',
      'tv',
      'balcony',
      'minibar',
      'privateBathroom',
      'safe',
      'coffeeMaker',
    ]),
    operationalStatus: 'active',
    bookedPeriods: [],
  },

  // Hotel 3: Морський Бриз Одеса
  {
    id: 'room-301',
    hotelId: 'hotel-3',
    roomNumber: '15',
    roomType: 'Deluxe',
    pricePerNight: 2400,
    capacity: 2,
    areaSqm: 28,
    description: 'Номер із просторим балконом у бік моря.',
    images: [
      {
        id: 'r301-1',
        url: makeRoomPhoto('Deluxe — №15', 'Балкон із морським бризом', '#38bdf8', '#0369a1'),
        alt: 'Номер №15 в Одесі',
        order: 1,
        isCover: true,
      },
    ],
    amenities: makeRoomAmenities(['airConditioning', 'tv', 'balcony', 'privateBathroom']),
    operationalStatus: 'active',
    bookedPeriods: [],
  },
  {
    id: 'room-302',
    hotelId: 'hotel-3',
    roomNumber: '21',
    roomType: 'Family',
    pricePerNight: 3450,
    capacity: 4,
    areaSqm: 42,
    description: 'Курортний сімейний номер із двома окремими спальнями.',
    images: [
      {
        id: 'r302-1',
        url: makeRoomPhoto('Family — №21', 'Номер для сімейного відпочинку', '#38bdf8', '#0f766e'),
        alt: 'Сімейний номер №21 в Одесі',
        order: 1,
        isCover: true,
      },
    ],
    amenities: makeRoomAmenities(['airConditioning', 'tv', 'balcony', 'privateBathroom', 'minibar']),
    operationalStatus: 'active',
    bookedPeriods: [],
  },

  // Hotel 4: Карпатський Затишок
  {
    id: 'room-401',
    hotelId: 'hotel-4',
    roomNumber: '4',
    roomType: 'Standard',
    pricePerNight: 1450,
    capacity: 2,
    areaSqm: 20,
    description: 'Теплий дерев’яний номер із видом на смерековий схил.',
    images: [
      {
        id: 'r401-1',
        url: makeRoomPhoto('Standard — №4', 'Карпатський брус і вид на гори', '#4ade80', '#14532d'),
        alt: 'Номер №4 у Яремче',
        order: 1,
        isCover: true,
      },
    ],
    amenities: makeRoomAmenities(['tv', 'balcony', 'privateBathroom', 'hairdryer']),
    operationalStatus: 'active',
    bookedPeriods: [],
  },
  {
    id: 'room-402',
    hotelId: 'hotel-4',
    roomNumber: '8',
    roomType: 'Family',
    pricePerNight: 2800,
    capacity: 5,
    areaSqm: 48,
    description: 'Дворівневий шале-номер для компанії або великої родини.',
    images: [
      {
        id: 'r402-1',
        url: makeRoomPhoto('Family — №8', 'Дворівневе шале на 5 гостей', '#4ade80', '#166534'),
        alt: 'Сімейний номер №8 у Яремче',
        order: 1,
        isCover: true,
      },
    ],
    amenities: makeRoomAmenities(['tv', 'balcony', 'privateBathroom', 'coffeeMaker']),
    operationalStatus: 'active',
    bookedPeriods: [{ checkIn: addDaysIso(NOW, 1), checkOut: addDaysIso(NOW, 4) }],
  },

  // Hotel 5: Бутик-готель Поділ
  {
    id: 'room-501',
    hotelId: 'hotel-5',
    roomNumber: '7',
    roomType: 'Standard',
    pricePerNight: 1550,
    capacity: 2,
    areaSqm: 19,
    images: [],
    amenities: makeRoomAmenities(['airConditioning', 'privateBathroom']),
    operationalStatus: 'active',
    bookedPeriods: [],
  },

  // Hotel 6: Дніпро Панорама
  {
    id: 'room-601',
    hotelId: 'hotel-6',
    roomNumber: '402',
    roomType: 'Deluxe',
    pricePerNight: 2200,
    capacity: 2,
    areaSqm: 29,
    images: [
      {
        id: 'r601-1',
        url: makeRoomPhoto('Deluxe — №402', 'Вид на Січеславську Набережну', '#38bdf8', '#1e3a8a'),
        alt: 'Номер №402 у Дніпрі',
        order: 1,
        isCover: true,
      },
    ],
    amenities: makeRoomAmenities(['airConditioning', 'tv', 'privateBathroom', 'workDesk', 'safe']),
    operationalStatus: 'active',
    bookedPeriods: [],
  },

  // Hotel 7: Харків Прем’єр Лофт
  {
    id: 'room-701',
    hotelId: 'hotel-7',
    roomNumber: '18',
    roomType: 'Standard',
    pricePerNight: 1600,
    capacity: 2,
    areaSqm: 23,
    images: [
      {
        id: 'r701-1',
        url: makeRoomPhoto('Standard — №18', 'Лофт-студія з робочою зоною', '#a78bfa', '#312e81'),
        alt: 'Номер №18 у Харкові',
        order: 1,
        isCover: true,
      },
    ],
    amenities: makeRoomAmenities(['airConditioning', 'tv', 'privateBathroom', 'workDesk']),
    operationalStatus: 'active',
    bookedPeriods: [],
  },

  // Hotel 8: Буковина Резиденс
  {
    id: 'room-801',
    hotelId: 'hotel-8',
    roomNumber: '3',
    roomType: 'Deluxe',
    pricePerNight: 1950,
    capacity: 3,
    areaSqm: 31,
    images: [
      {
        id: 'r801-1',
        url: makeRoomPhoto('Deluxe — №3', 'Історичний квартал Чернівців', '#f472b6', '#500724'),
        alt: 'Номер №3 у Чернівцях',
        order: 1,
        isCover: true,
      },
    ],
    amenities: makeRoomAmenities(['airConditioning', 'tv', 'balcony', 'privateBathroom']),
    operationalStatus: 'active',
    bookedPeriods: [],
  },
];
