import type { Hotel, HotelAmenities } from '@/types';
import { createEditorialSceneUrl } from './mockImages';

const DEFAULT_AMENITIES: HotelAmenities = {
  wifi: false,
  parking: false,
  restaurant: false,
  pool: false,
  gym: false,
  spa: false,
  breakfast: false,
  reception24: false,
  petFriendly: false,
  airportShuttle: false,
};

function makeAmenities(enabled: (keyof HotelAmenities)[]): HotelAmenities {
  const result: HotelAmenities = { ...DEFAULT_AMENITIES };
  for (const key of enabled) {
    result[key] = true;
  }
  return result;
}

export const MOCK_HOTELS: Hotel[] = [
  {
    id: 'hotel-1',
    name: 'SmartHouse Київ',
    city: 'Київ',
    district: 'Шевченківський',
    street: 'Хрещатик',
    buildingNumber: '47',
    address: 'м. Київ, вул. Хрещатик, буд. 47',
    shortDescription:
      'Сучасний міський готель у центрі Києва з швидким безключовим доступом, робочими зонами та панорамним видом на центр.',
    description:
      'SmartHouse Київ поєднує комфорт бутик-готелю з продуманою ергономікою для ділових поїздок та вікендів у столиці. Готель розташовано за кілька хвилин пішки від головних транспортних вузлів, культурних локацій і ресторанів.\n\nУ кожному номері передбачено ортопедичні матраци, шумоізоляцію та стабільний високошвидкісний Wi-Fi. Для гостей працюють цілодобова рецепція, сніданки у форматі шведського столу та підземний паркінг.',
    coverImageUrl: createEditorialSceneUrl({
      title: 'SmartHouse Київ',
      subtitle: 'Фасад і лобі на Хрещатику',
      accent: '#2dd4bf',
      bgStart: '#134e4a',
      bgEnd: '#0f172a',
    }),
    images: [
      {
        id: 'h1-img-1',
        url: createEditorialSceneUrl({
          title: 'SmartHouse Київ — Лобі',
          subtitle: 'Головний вхід та рецепція 24/7',
          accent: '#2dd4bf',
          bgStart: '#134e4a',
          bgEnd: '#0f172a',
        }),
        alt: 'Головний хол і рецепція готелю SmartHouse Київ',
        order: 1,
        isCover: true,
      },
      {
        id: 'h1-img-2',
        url: createEditorialSceneUrl({
          title: 'SmartHouse Київ — Тераса',
          subtitle: 'Панорамна лаунж-зона для сніданків',
          accent: '#f59e0b',
          bgStart: '#1e3a5f',
          bgEnd: '#134e4a',
        }),
        alt: 'Тераса для сніданків у SmartHouse Київ',
        order: 2,
      },
      {
        id: 'h1-img-3',
        url: createEditorialSceneUrl({
          title: 'SmartHouse Київ — Коворкінг',
          subtitle: 'Тиха зона для роботи та зустрічей',
          accent: '#38bdf8',
          bgStart: '#0f3d5e',
          bgEnd: '#1e293b',
        }),
        alt: 'Коворкінг-зона в готелі SmartHouse Київ',
        order: 3,
      },
      {
        id: 'h1-img-4',
        url: createEditorialSceneUrl({
          title: 'SmartHouse Київ — Фітнес',
          subtitle: 'Зала з тренажерами для гостей',
          accent: '#34d399',
          bgStart: '#14532d',
          bgEnd: '#0f172a',
        }),
        alt: 'Фітнес-зала готелю SmartHouse Київ',
        order: 4,
      },
      {
        id: 'h1-img-5',
        url: createEditorialSceneUrl({
          title: 'SmartHouse Київ — Ресторан',
          subtitle: 'Авторська кухня та ранкова кава',
          accent: '#fb923c',
          bgStart: '#431407',
          bgEnd: '#1c1917',
        }),
        alt: 'Ресторан при готелі SmartHouse Київ',
        order: 5,
      },
    ],
    rating: 4.8,
    reviewsCount: 142,
    amenities: makeAmenities([
      'wifi',
      'parking',
      'restaurant',
      'gym',
      'breakfast',
      'reception24',
      'airportShuttle',
    ]),
    coordinates: { lat: 50.4452, lng: 30.5204 },
    contacts: {
      phone: '+380 44 234 56 78',
      email: 'booking@smarthouse-kyiv.ua',
      website: 'https://smarthouse-kyiv.example.ua',
      instagram: '@smarthouse_kyiv',
      telegram: '@smarthouse_support',
    },
    createdAt: '2026-09-10T09:00:00.000Z',
  },
  {
    id: 'hotel-2',
    name: 'Гранд Готель Львів',
    city: 'Львів',
    district: 'Галицький',
    street: 'Проспект Свободи',
    buildingNumber: '13',
    address: 'м. Львів, просп. Свободи, буд. 13',
    shortDescription:
      'Класичний готель біля Оперного театру з вишуканими інтер’єрами, СПА-зоною та сніданками у внутрішньому дворику.',
    description:
      'Гранд Готель Львів розташований у серці історичного центру на проспекті Свободи. Вишукана архітектура кінця XIX століття гармонійно поєднується тут із сучасним сервісом.\n\nГості мають доступ до СПА-зони з критим басейном, ресторану галицької та європейської кухні, а також послуг консьєржа.',
    coverImageUrl: createEditorialSceneUrl({
      title: 'Гранд Готель Львів',
      subtitle: 'Історичний центр біля Оперного театру',
      accent: '#fbbf24',
      bgStart: '#3f2e1f',
      bgEnd: '#1f2937',
    }),
    images: [
      {
        id: 'h2-img-1',
        url: createEditorialSceneUrl({
          title: 'Гранд Готель Львів — Фасад',
          subtitle: 'Проспект Свободи, 13',
          accent: '#fbbf24',
          bgStart: '#3f2e1f',
          bgEnd: '#1f2937',
        }),
        alt: 'Фасад Гранд Готелю у Львові',
        order: 1,
        isCover: true,
      },
      {
        id: 'h2-img-2',
        url: createEditorialSceneUrl({
          title: 'Гранд Готель Львів — СПА',
          subtitle: 'Басейн та сауна для відпочинку',
          accent: '#2dd4bf',
          bgStart: '#115e59',
          bgEnd: '#1e293b',
        }),
        alt: 'СПА-зона з басейном у Гранд Готелі Львів',
        order: 2,
      },
      {
        id: 'h2-img-3',
        url: createEditorialSceneUrl({
          title: 'Гранд Готель Львів — Дворик',
          subtitle: 'Сніданки на свіжому повітрі',
          accent: '#fb923c',
          bgStart: '#4a2c2a',
          bgEnd: '#1e1b4b',
        }),
        alt: 'Внутрішній дворик Гранд Готелю Львів',
        order: 3,
      },
    ],
    rating: 4.9,
    reviewsCount: 218,
    amenities: makeAmenities([
      'wifi',
      'parking',
      'restaurant',
      'pool',
      'spa',
      'breakfast',
      'reception24',
    ]),
    coordinates: { lat: 49.8419, lng: 24.0274 },
    contacts: {
      phone: '+380 32 255 10 20',
      email: 'stay@grand-lviv.example.ua',
      website: 'https://grand-lviv.example.ua',
    },
    createdAt: '2026-09-12T11:30:00.000Z',
  },
  {
    id: 'hotel-3',
    name: 'Морський Бриз Одеса',
    city: 'Одеса',
    district: 'Приморський',
    street: 'Французький бульвар',
    buildingNumber: '60',
    address: 'м. Одеса, Французький бульвар, буд. 60',
    shortDescription:
      'Курортний готель за 5 хвилин від узбережжя Чорного моря з відкритим басейном, сімейними номерами та зоною барбекю.',
    description:
      'Морський Бриз Одеса створений для спокійного відпочинку біля моря. Просторі балкони, зелена закрита територія та відкритий басейн роблять готель зручним як для пар, так і для родин із дітьми.\n\nПоруч пролягає Траса здоров’я та спуск до пляжу, а до центру міста можна дістатися за 15 хвилин.',
    coverImageUrl: createEditorialSceneUrl({
      title: 'Морський Бриз Одеса',
      subtitle: 'Узбережжя та відкритий басейн',
      accent: '#38bdf8',
      bgStart: '#0369a1',
      bgEnd: '#0f172a',
    }),
    images: [
      {
        id: 'h3-img-1',
        url: createEditorialSceneUrl({
          title: 'Морський Бриз — Басейн',
          subtitle: 'Тераса з видом на море',
          accent: '#38bdf8',
          bgStart: '#0369a1',
          bgEnd: '#0f172a',
        }),
        alt: 'Басейн і тераса готелю Морський Бриз в Одесі',
        order: 1,
        isCover: true,
      },
      {
        id: 'h3-img-2',
        url: createEditorialSceneUrl({
          title: 'Морський Бриз — Сімейна зона',
          subtitle: 'Затишний сад на Французькому бульварі',
          accent: '#34d399',
          bgStart: '#0f766e',
          bgEnd: '#1e293b',
        }),
        alt: 'Зелена зона відпочинку в готелі Морський Бриз',
        order: 2,
      },
    ],
    rating: 4.6,
    reviewsCount: 94,
    amenities: makeAmenities(['wifi', 'parking', 'pool', 'breakfast', 'petFriendly']),
    coordinates: { lat: 46.4472, lng: 30.7615 },
    contacts: {
      phone: '+380 48 700 44 11',
      instagram: '@morskyi_briz_odesa',
    },
    createdAt: '2026-09-14T14:00:00.000Z',
  },
  {
    id: 'hotel-4',
    name: 'Карпатський Затишок',
    city: 'Яремче',
    street: 'Свободи',
    buildingNumber: '284',
    address: 'м. Яремче, вул. Свободи, буд. 284',
    shortDescription:
      'Дерев’яний гірський готель серед смерек із краєвидом на Карпати, камінною залою та гуцульською кухнею.',
    // Intentionally one long single-block paragraph without \n\n to exercise Intl.Segmenter splitting.
    description:
      'Карпатський Затишок розташований на тихій лісовій галявині неподалік річки Прут, де гірське повітря відчувається з перших хвилин перебування. Архітектура комплексу виконана з натурального карпатського бруса, що забезпечує приємний мікроклімат у будь-яку пору року. Вранці гостям подають свіжі фермерські сири, домашню випічку та трав’яний чай із високогірних полонин. Після піших маршрутів чи катання на лижах можна зігрітися в затишній камінній залі або замовити карпатський чан під відкритим небом. Персонал допомагає з організацією екскурсій до водоспаду Пробій, скель Довбуша та найближчих гірськолижних витягів. Для мандрівників на автомобілі передбачено безкоштовну охоронювану парковку та зручний заїзд із центральної дороги.',
    coverImageUrl: createEditorialSceneUrl({
      title: 'Карпатський Затишок',
      subtitle: 'Гірський краєвид у Яремче',
      accent: '#4ade80',
      bgStart: '#14532d',
      bgEnd: '#0f172a',
    }),
    images: [
      {
        id: 'h4-img-1',
        url: createEditorialSceneUrl({
          title: 'Карпатський Затишок — Шале',
          subtitle: 'Дерев’яний корпус серед смерек',
          accent: '#4ade80',
          bgStart: '#14532d',
          bgEnd: '#0f172a',
        }),
        alt: 'Дерев’яний корпус готелю Карпатський Затишок у Яремче',
        order: 1,
        isCover: true,
      },
    ],
    rating: 4.7,
    reviewsCount: 67,
    amenities: makeAmenities(['wifi', 'parking', 'restaurant', 'breakfast', 'petFriendly']),
    coordinates: { lat: 48.4475, lng: 24.5542 },
    contacts: {
      phone: '+380 97 312 88 00',
    },
    createdAt: '2026-09-16T08:15:00.000Z',
  },
  {
    id: 'hotel-5',
    name: 'Бутик-готель Поділ',
    city: 'Київ',
    district: 'Подільський',
    street: 'Сагайдачного',
    buildingNumber: '22',
    address: 'м. Київ, вул. Петра Сагайдачного, буд. 22',
    shortDescription:
      'Камерний міський готель на Подолі для коротких бізнес-візитів та прогулянок історичним кварталом.',
    description:
      'Бутик-готель Поділ орієнтований на гостей, які цінують тихі номери у пішій доступності до Контрактової площі та Андріївського узвозу. Лаконічний дизайн і просте заселення без черг дозволяють зосередитися на справах або відпочинку.',
    // Intentionally 0 images and all amenities false to verify fallback placeholder & hidden amenities section.
    images: [],
    amenities: makeAmenities([]),
    coordinates: { lat: 50.4619, lng: 30.5223 },
    createdAt: '2026-09-18T16:45:00.000Z',
  },
  {
    id: 'hotel-6',
    name: 'Дніпро Панорама',
    city: 'Дніпро',
    district: 'Соборний',
    street: 'Січеславська Набережна',
    buildingNumber: '33',
    address: 'м. Дніпро, вул. Січеславська Набережна, буд. 33',
    shortDescription:
      'Діловий готель на набережній Дніпра з конференц-залами, панорамними вікнами та рестораном.',
    description:
      'Дніпро Панорама пропонує комфортні номери з видом на річку Дніпро, швидкий Wi-Fi та зручний виїзд у діловий центр міста.',
    coverImageUrl: createEditorialSceneUrl({
      title: 'Дніпро Панорама',
      subtitle: 'Січеславська Набережна',
      accent: '#38bdf8',
      bgStart: '#1e3a8a',
      bgEnd: '#0f172a',
    }),
    images: [
      {
        id: 'h6-img-1',
        url: createEditorialSceneUrl({
          title: 'Дніпро Панорама',
          subtitle: 'Вид на річку Дніпро',
          accent: '#38bdf8',
          bgStart: '#1e3a8a',
          bgEnd: '#0f172a',
        }),
        alt: 'Фасад готелю Дніпро Панорама',
        order: 1,
        isCover: true,
      },
    ],
    rating: 4.5,
    reviewsCount: 53,
    amenities: makeAmenities(['wifi', 'parking', 'restaurant', 'gym', 'reception24']),
    coordinates: { lat: 48.4666, lng: 35.0596 },
    contacts: {
      phone: '+380 56 790 12 34',
      email: 'info@dnipro-panorama.example.ua',
    },
    createdAt: '2026-09-20T10:00:00.000Z',
  },
  {
    id: 'hotel-7',
    name: 'Харків Прем’єр Лофт',
    city: 'Харків',
    district: 'Шевченківський',
    street: 'Науки',
    buildingNumber: '14',
    address: 'м. Харків, просп. Науки, буд. 14',
    shortDescription:
      'Стильні номери у форматі лофт поруч із парком та станцією метро для робочих поїздок.',
    description:
      'Харків Прем’єр Лофт поєднує сучасну інженерію, резервне живлення, безперебійний інтернет та просторі робочі столи в кожному номері.',
    coverImageUrl: createEditorialSceneUrl({
      title: 'Харків Прем’єр Лофт',
      subtitle: 'Проспект Науки, 14',
      accent: '#a78bfa',
      bgStart: '#312e81',
      bgEnd: '#111827',
    }),
    images: [
      {
        id: 'h7-img-1',
        url: createEditorialSceneUrl({
          title: 'Харків Прем’єр Лофт',
          subtitle: 'Інтер’єр у стилі лофт',
          accent: '#a78bfa',
          bgStart: '#312e81',
          bgEnd: '#111827',
        }),
        alt: 'Інтер’єр готелю Харків Прем’єр Лофт',
        order: 1,
        isCover: true,
      },
    ],
    rating: 4.7,
    reviewsCount: 81,
    amenities: makeAmenities(['wifi', 'parking', 'breakfast', 'reception24']),
    coordinates: { lat: 50.0091, lng: 36.2286 },
    contacts: {
      phone: '+380 57 720 33 44',
      email: 'desk@kharkiv-loft.example.ua',
    },
    createdAt: '2026-09-22T12:00:00.000Z',
  },
  {
    id: 'hotel-8',
    name: 'Буковина Резиденс',
    city: 'Чернівці',
    street: 'Ольги Кобилянської',
    buildingNumber: '9',
    address: 'м. Чернівці, вул. Ольги Кобилянської, буд. 9',
    shortDescription:
      'Затишний готель на пішохідній вулиці в центрі Чернівців за 10 хвилин від університету.',
    description:
      'Буковина Резиденс розташований на головній прогулянковій вулиці Чернівців. Тихий внутрішній двір, локальна випічка на сніданок і привітний сервіс створюють атмосферу комфортної подорожі.',
    coverImageUrl: createEditorialSceneUrl({
      title: 'Буковина Резиденс',
      subtitle: 'Пішохідна вулиця Чернівців',
      accent: '#f472b6',
      bgStart: '#500724',
      bgEnd: '#1e1b4b',
    }),
    images: [
      {
        id: 'h8-img-1',
        url: createEditorialSceneUrl({
          title: 'Буковина Резиденс',
          subtitle: 'Вул. Ольги Кобилянської',
          accent: '#f472b6',
          bgStart: '#500724',
          bgEnd: '#1e1b4b',
        }),
        alt: 'Будівля готелю Буковина Резиденс у Чернівцях',
        order: 1,
        isCover: true,
      },
    ],
    rating: 4.8,
    reviewsCount: 44,
    amenities: makeAmenities(['wifi', 'breakfast', 'airportShuttle']),
    coordinates: { lat: 48.2896, lng: 25.9369 },
    contacts: {
      phone: '+380 37 251 88 10',
      website: 'https://bukovyna-residence.example.ua',
    },
    createdAt: '2026-09-24T09:30:00.000Z',
  },
];
