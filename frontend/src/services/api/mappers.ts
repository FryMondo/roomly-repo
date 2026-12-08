import type {
  Booking,
  Hotel,
  HotelAmenities,
  Room,
  RoomAmenities,
  User,
} from '@/types';
import { countNights } from '@/utils/stayDates';
import type {
  GatewayBookingResponseDto,
  GatewayHotelResponseDto,
  GatewayRoomResponseDto,
  GatewayUserResponseDto,
} from './dto';

const EMPTY_HOTEL_AMENITIES: HotelAmenities = {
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

const EMPTY_ROOM_AMENITIES: RoomAmenities = {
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

export function parseDecimalPrice(raw: number | string): number {
  const parsed = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function mapHotelDto(dto: GatewayHotelResponseDto): Hotel {
  return {
    id: String(dto.id),
    name: dto.name,
    city: dto.city,
    address: dto.address,
    shortDescription: `${dto.city} · ${dto.address}`,
    description: `${dto.name} — ${dto.city}, ${dto.address}.`,
    images: [],
    amenities: { ...EMPTY_HOTEL_AMENITIES },
    createdAt: dto.createdAt,
  };
}

export function mapRoomDto(dto: GatewayRoomResponseDto): Room {
  // Phase 2 backend blocker: current cfd773d DTO has only boolean `isAvailable`
  // without `bookedPeriods`, `capacity`, `areaSqm`, `description`, or `amenities`.
  return {
    id: String(dto.id),
    hotelId: String(dto.hotelId),
    roomNumber: dto.number,
    roomType: dto.roomType,
    pricePerNight: parseDecimalPrice(dto.pricePerNight),
    capacity: 2,
    images: [],
    amenities: { ...EMPTY_ROOM_AMENITIES },
    operationalStatus: dto.isAvailable ? 'active' : 'maintenance',
    bookedPeriods: [],
  };
}

export function mapBookingDto(
  dto: GatewayBookingResponseDto,
  context?: {
    hotelId?: string;
    hotelName?: string;
    roomNumber?: string;
    roomType?: string;
    guests?: number;
    pricePerNight?: number;
  },
): Booking {
  const nights = Math.max(1, countNights(dto.checkIn, dto.checkOut));
  const pricePerNight = context?.pricePerNight ?? 0;
  return {
    id: String(dto.id),
    code: `RML-${dto.id}`,
    hotelId: context?.hotelId ?? '',
    hotelName: context?.hotelName ?? '',
    roomId: String(dto.roomId),
    roomNumber: context?.roomNumber ?? String(dto.roomId),
    roomType: context?.roomType ?? '',
    userId: String(dto.userId),
    checkIn: dto.checkIn,
    checkOut: dto.checkOut,
    guests: context?.guests ?? 1,
    nights,
    pricePerNight,
    totalPrice: nights * pricePerNight,
    currency: 'UAH',
    status: dto.status,
    createdAt: dto.createdAt,
  };
}

export function mapUserDto(dto: GatewayUserResponseDto): User {
  // Phase 2 backend blocker: `GET /users/me` currently returns id/email/timestamps only.
  return {
    id: dto.id,
    email: dto.email,
    role: 'CLIENT',
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}
