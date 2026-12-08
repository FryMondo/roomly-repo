import type {
  AuthSession,
  Booking,
  CreateBookingInput,
  Hotel,
  HotelCatalogItem,
  HotelRatingSummary,
  HotelsQueryParams,
  PaginatedResult,
  Room,
  SignInInput,
  SignUpInput,
  UpdateProfileInput,
  User,
} from '@/types';

export interface HotelRepository {
  listCatalog(params: HotelsQueryParams): Promise<PaginatedResult<HotelCatalogItem>>;
  getById(hotelId: string): Promise<Hotel>;
  rateHotel(hotelId: string, score: number): Promise<HotelRatingSummary>;
  getMyRating(hotelId: string): Promise<number | null>;
}

export interface RoomRepository {
  listByHotel(hotelId: string): Promise<Room[]>;
  getById(hotelId: string, roomId: string): Promise<Room>;
}

export interface BookingRepository {
  create(input: CreateBookingInput): Promise<Booking>;
  getById(bookingId: string): Promise<Booking>;
  listMyBookings(): Promise<Booking[]>;
  cancel(bookingId: string): Promise<Booking>;
}

export interface AuthRepository {
  getMe(): Promise<User | null>;
  signIn(input: SignInInput): Promise<AuthSession>;
  signUp(input: SignUpInput): Promise<AuthSession>;
  logout(): Promise<void>;
  updateProfile(input: UpdateProfileInput): Promise<User>;
}

export interface ServiceRegistry {
  hotels: HotelRepository;
  rooms: RoomRepository;
  bookings: BookingRepository;
  auth: AuthRepository;
}
