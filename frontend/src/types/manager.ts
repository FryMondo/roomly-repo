import type { Booking, BookingStatus } from './booking';
import type { Hotel, HotelAmenities, HotelContacts } from './hotel';
import type { RoomAmenities, RoomOperationalStatus, RoomType } from './room';

export type ModerationRequestType = 'new_hotel' | 'hotel_update';

export type ModerationRequestStatus = 'pending' | 'approved' | 'rejected';

export interface HotelSignificantChanges {
  name?: string;
  city?: string;
  district?: string;
  street?: string;
  buildingNumber?: string;
  address?: string;
  shortDescription?: string;
  description?: string;
}

export interface ModerationRequest {
  id: string;
  hotelId: string;
  hotelName: string;
  managerId: string;
  type: ModerationRequestType;
  status: ModerationRequestStatus;
  proposedChanges?: HotelSignificantChanges;
  previousValues?: HotelSignificantChanges;
  submittedAt: string;
  reviewedAt?: string;
  comment?: string;
}

export interface HotelPhotoInput {
  url: string;
  alt?: string;
}

export interface CreateHotelInput {
  name: string;
  city: string;
  district?: string;
  street?: string;
  buildingNumber?: string;
  shortDescription: string;
  description: string;
  contacts?: HotelContacts;
  amenities: HotelAmenities;
  images: HotelPhotoInput[];
}

export type UpdateHotelInput = CreateHotelInput;

export interface UpdateHotelResult {
  hotel: Hotel;
  sentToModeration: boolean;
  moderationRequest?: ModerationRequest;
}

export interface CreateRoomInput {
  roomNumber: string;
  roomType: RoomType;
  capacity: number;
  areaSqm?: number;
  pricePerNight: number;
  description?: string;
  images: HotelPhotoInput[];
  amenities: RoomAmenities;
  operationalStatus: RoomOperationalStatus;
}

export type UpdateRoomInput = CreateRoomInput;

export interface ManagerHotelItem {
  hotel: Hotel;
  roomsCount: number;
  activeRoomsCount: number;
  maintenanceRoomsCount: number;
  pendingModerationRequest?: ModerationRequest;
}

export interface ManagerHotelDetails {
  hotel: Hotel;
  roomsCount: number;
  activeRoomsCount: number;
  maintenanceRoomsCount: number;
  pendingModerationRequest?: ModerationRequest;
  latestModerationRequest?: ModerationRequest;
}

export interface ManagerBookingGuest {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  telegram?: string;
}

export interface ManagerBooking extends Booking {
  guest: ManagerBookingGuest;
}

export interface ManagerBookingsQuery {
  hotelId?: string;
  status?: BookingStatus | 'all';
  search?: string;
  guestId?: string;
}

export interface ManagerGuestSummary {
  userId: string;
  fullName: string;
  email: string;
  phone?: string;
  telegram?: string;
  bookingsCount: number;
  activeBookingsCount: number;
  lastCheckIn: string;
  hotelNames: string[];
}

export interface ManagerDashboardData {
  managerId: string;
  kpi: {
    hotelsTotal: number;
    hotelsApproved: number;
    hotelsPendingModeration: number;
    hotelsRejected: number;
    roomsActive: number;
    roomsMaintenance: number;
    bookingsPending: number;
    bookingsConfirmed: number;
    bookingsCancelled: number;
  };
  recentBookings: ManagerBooking[];
}
