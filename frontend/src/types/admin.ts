import type { Booking, BookingStatus } from './booking';
import type { Hotel, HotelModerationStatus } from './hotel';
import type {
  ManagerBooking,
  ModerationRequest,
  ModerationRequestStatus,
  ModerationRequestType,
} from './manager';
import type { UserRole } from './role';
import type { Room } from './room';
import type { User } from './user';

export interface AdminUserSummary {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  telegram?: string;
  role: UserRole;
  isBlocked: boolean;
}

export interface AdminBookingItem extends ManagerBooking {
  hotelManagerId?: string;
  hotelManagerName?: string;
}

export interface AdminModerationRequestItem {
  request: ModerationRequest;
  hotel?: Hotel;
  manager?: AdminUserSummary;
}

export interface AdminModerationRequestDetails {
  request: ModerationRequest;
  hotel: Hotel;
  manager?: AdminUserSummary;
  roomsCount: number;
}

export interface AdminDashboardData {
  kpi: {
    hotelsTotal: number;
    hotelsApproved: number;
    hotelsPendingModeration: number;
    hotelsRejected: number;
    moderationPending: number;
    moderationTotal: number;
    usersTotal: number;
    usersActive: number;
    usersBlocked: number;
    managersTotal: number;
    managersActive: number;
    bookingsTotal: number;
    bookingsPending: number;
    bookingsConfirmed: number;
    bookingsCancelled: number;
  };
  recentPendingModeration: AdminModerationRequestItem[];
  recentBookings: AdminBookingItem[];
}

export interface AdminHotelsQuery {
  status?: HotelModerationStatus | 'all';
  search?: string;
}

export interface AdminHotelItem {
  hotel: Hotel;
  manager?: AdminUserSummary;
  roomsCount: number;
  activeRoomsCount: number;
  maintenanceRoomsCount: number;
  bookingsCount: number;
  pendingModerationRequest?: ModerationRequest;
}

export interface AdminHotelDetails {
  hotel: Hotel;
  manager?: AdminUserSummary;
  rooms: Room[];
  recentBookings: AdminBookingItem[];
  pendingModerationRequest?: ModerationRequest;
  latestModerationRequest?: ModerationRequest;
}

export interface AdminUsersQuery {
  search?: string;
  role?: UserRole | 'all';
  status?: 'all' | 'active' | 'blocked';
}

export interface AdminUserListItem {
  user: User;
  bookingsCount: number;
  hotelsCount: number;
}

export interface AdminUserDetails {
  user: User;
  stats: {
    bookingsTotal: number;
    bookingsActive: number;
    bookingsCancelled: number;
    hotelsCount: number;
  };
  assignedHotels: Hotel[];
  recentBookings: Booking[];
}

export interface AdminManagerHotelSummary {
  id: string;
  name: string;
  city: string;
  moderationStatus: HotelModerationStatus;
}

export interface AdminManagerItem {
  user: User;
  hotels: AdminManagerHotelSummary[];
  hotelsCount: number;
  activeBookingsCount: number;
}

export interface AdminRoleSummary {
  role: UserRole;
  totalUsers: number;
  activeUsers: number;
  blockedUsers: number;
}

export interface AdminRolesOverview {
  roles: AdminRoleSummary[];
  totalUsers: number;
}

export interface AdminModerationQuery {
  status?: ModerationRequestStatus | 'all';
  type?: ModerationRequestType | 'all';
}

export interface AdminBookingsQuery {
  hotelId?: string;
  status?: BookingStatus | 'all';
  search?: string;
}
