import type {
  AdminBookingItem,
  AdminBookingsQuery,
  AdminDashboardData,
  AdminHotelDetails,
  AdminHotelItem,
  AdminHotelsQuery,
  AdminManagerItem,
  AdminModerationQuery,
  AdminModerationRequestDetails,
  AdminModerationRequestItem,
  AdminRolesOverview,
  AdminUserDetails,
  AdminUserListItem,
  AdminUsersQuery,
  AuthSession,
  Booking,
  CreateBookingInput,
  CreateHotelInput,
  CreateRoomInput,
  Hotel,
  HotelCatalogItem,
  HotelRatingSummary,
  HotelsQueryParams,
  ManagerBooking,
  ManagerBookingsQuery,
  ManagerDashboardData,
  ManagerGuestSummary,
  ManagerHotelDetails,
  ManagerHotelItem,
  PaginatedResult,
  Room,
  RoomOperationalStatus,
  SignInInput,
  SignUpInput,
  UpdateHotelInput,
  UpdateHotelResult,
  UpdateProfileInput,
  UpdateRoomInput,
  User,
  UserRole,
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

export interface ManagerRepository {
  listManagerDashboard(managerId: string): Promise<ManagerDashboardData>;
  listManagerHotels(managerId: string): Promise<ManagerHotelItem[]>;
  getManagerHotel(managerId: string, hotelId: string): Promise<ManagerHotelDetails>;
  createHotel(managerId: string, input: CreateHotelInput): Promise<Hotel>;
  updateHotel(managerId: string, hotelId: string, input: UpdateHotelInput): Promise<UpdateHotelResult>;
  listManagerRooms(managerId: string, hotelId: string): Promise<Room[]>;
  createRoom(managerId: string, hotelId: string, input: CreateRoomInput): Promise<Room>;
  updateRoom(
    managerId: string,
    hotelId: string,
    roomId: string,
    input: UpdateRoomInput,
  ): Promise<Room>;
  toggleRoomMaintenance(
    managerId: string,
    hotelId: string,
    roomId: string,
    nextStatus?: RoomOperationalStatus,
  ): Promise<Room>;
  listManagerBookings(
    managerId: string,
    query?: ManagerBookingsQuery,
  ): Promise<ManagerBooking[]>;
  getManagerBooking(managerId: string, bookingId: string): Promise<ManagerBooking>;
  confirmBooking(managerId: string, bookingId: string): Promise<ManagerBooking>;
  cancelManagerBooking(managerId: string, bookingId: string): Promise<ManagerBooking>;
  listManagerGuests(managerId: string, search?: string): Promise<ManagerGuestSummary[]>;
}

export interface AdminRepository {
  getAdminDashboard(): Promise<AdminDashboardData>;
  listAllHotels(query?: AdminHotelsQuery): Promise<AdminHotelItem[]>;
  getAdminHotelDetails(hotelId: string): Promise<AdminHotelDetails>;
  assignHotelManager(hotelId: string, managerId: string): Promise<AdminHotelDetails>;
  listUsers(query?: AdminUsersQuery): Promise<AdminUserListItem[]>;
  getUserById(userId: string): Promise<AdminUserDetails>;
  updateUserRole(userId: string, role: UserRole): Promise<User>;
  toggleUserBlocked(userId: string, isBlocked: boolean): Promise<User>;
  listManagers(): Promise<AdminManagerItem[]>;
  getRolesOverview(): Promise<AdminRolesOverview>;
  listModerationRequests(query?: AdminModerationQuery): Promise<AdminModerationRequestItem[]>;
  getModerationRequest(requestId: string): Promise<AdminModerationRequestDetails>;
  approveModerationRequest(
    requestId: string,
    comment?: string,
  ): Promise<AdminModerationRequestDetails>;
  rejectModerationRequest(
    requestId: string,
    comment: string,
  ): Promise<AdminModerationRequestDetails>;
  listAllBookings(query?: AdminBookingsQuery): Promise<AdminBookingItem[]>;
  confirmAdminBooking(bookingId: string): Promise<AdminBookingItem>;
  cancelAdminBooking(bookingId: string): Promise<AdminBookingItem>;
}

export interface ServiceRegistry {
  hotels: HotelRepository;
  rooms: RoomRepository;
  bookings: BookingRepository;
  auth: AuthRepository;
  manager: ManagerRepository;
  admin: AdminRepository;
}
