export type HotelAmenityKey =
  | 'wifi'
  | 'parking'
  | 'restaurant'
  | 'pool'
  | 'gym'
  | 'spa'
  | 'breakfast'
  | 'reception24'
  | 'petFriendly'
  | 'airportShuttle';

export type HotelAmenities = Record<HotelAmenityKey, boolean>;

export interface MediaImage {
  id: string;
  url: string;
  alt: string;
  order: number;
  isCover?: boolean;
}

export interface HotelCoordinates {
  lat: number;
  lng: number;
}

export interface HotelContacts {
  phone?: string;
  email?: string;
  website?: string;
  instagram?: string;
  facebook?: string;
  telegram?: string;
}

export type HotelModerationStatus = 'approved' | 'pending_moderation' | 'rejected';

export interface Hotel {
  id: string;
  name: string;
  city: string;
  district?: string;
  street?: string;
  buildingNumber?: string;
  address: string;
  shortDescription: string;
  description: string;
  coverImageUrl?: string;
  images: MediaImage[];
  rating?: number;
  reviewsCount?: number;
  amenities: HotelAmenities;
  coordinates?: HotelCoordinates;
  contacts?: HotelContacts;
  managerId?: string;
  moderationStatus?: HotelModerationStatus;
  moderationComment?: string;
  createdAt: string;
}

export interface HotelCatalogItem {
  hotel: Hotel;
  /** Minimum price per night among rooms matching active filters (or all hotel rooms when unfiltered). */
  minPricePerNight: number | null;
  matchingRoomsCount: number;
}

export type HotelSortOption =
  | 'price_asc'
  | 'price_desc'
  | 'rating_desc'
  | 'name_asc'
  | 'name_desc';

export interface RoomFilterParams {
  minPrice?: number;
  maxPrice?: number;
  guests?: number;
  roomTypes?: string[];
  dateFrom?: string;
  dateTo?: string;
}

export interface HotelsQueryParams extends RoomFilterParams {
  query?: string;
  minRating?: number;
  sort?: HotelSortOption;
  page?: number;
  pageSize?: number;
}

export interface HotelRatingSummary {
  hotelId: string;
  rating?: number;
  reviewsCount: number;
  myScore: number | null;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
