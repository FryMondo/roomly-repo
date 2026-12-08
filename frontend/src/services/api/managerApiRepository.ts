import { httpClient } from '@/api/httpClient';
import type { ManagerRepository } from '@/services/contracts';
import type {
  CreateHotelInput,
  CreateRoomInput,
  Hotel,
  ManagerBooking,
  ManagerBookingsQuery,
  ManagerDashboardData,
  ManagerGuestSummary,
  ManagerHotelDetails,
  ManagerHotelItem,
  Room,
  RoomOperationalStatus,
  UpdateHotelInput,
  UpdateHotelResult,
  UpdateRoomInput,
} from '@/types';

export const managerApiRepository: ManagerRepository = {
  async listManagerDashboard(managerId: string): Promise<ManagerDashboardData> {
    return httpClient.get<ManagerDashboardData>(
      `/manager/${encodeURIComponent(managerId)}/dashboard`,
    );
  },

  async listManagerHotels(managerId: string): Promise<ManagerHotelItem[]> {
    return httpClient.get<ManagerHotelItem[]>(
      `/manager/${encodeURIComponent(managerId)}/hotels`,
    );
  },

  async getManagerHotel(managerId: string, hotelId: string): Promise<ManagerHotelDetails> {
    return httpClient.get<ManagerHotelDetails>(
      `/manager/${encodeURIComponent(managerId)}/hotels/${encodeURIComponent(hotelId)}`,
    );
  },

  async createHotel(managerId: string, input: CreateHotelInput): Promise<Hotel> {
    return httpClient.post<Hotel>(
      `/manager/${encodeURIComponent(managerId)}/hotels`,
      input,
    );
  },

  async updateHotel(
    managerId: string,
    hotelId: string,
    input: UpdateHotelInput,
  ): Promise<UpdateHotelResult> {
    return httpClient.patch<UpdateHotelResult>(
      `/manager/${encodeURIComponent(managerId)}/hotels/${encodeURIComponent(hotelId)}`,
      input,
    );
  },

  async listManagerRooms(managerId: string, hotelId: string): Promise<Room[]> {
    return httpClient.get<Room[]>(
      `/manager/${encodeURIComponent(managerId)}/hotels/${encodeURIComponent(hotelId)}/rooms`,
    );
  },

  async createRoom(managerId: string, hotelId: string, input: CreateRoomInput): Promise<Room> {
    return httpClient.post<Room>(
      `/manager/${encodeURIComponent(managerId)}/hotels/${encodeURIComponent(hotelId)}/rooms`,
      input,
    );
  },

  async updateRoom(
    managerId: string,
    hotelId: string,
    roomId: string,
    input: UpdateRoomInput,
  ): Promise<Room> {
    return httpClient.patch<Room>(
      `/manager/${encodeURIComponent(managerId)}/hotels/${encodeURIComponent(hotelId)}/rooms/${encodeURIComponent(roomId)}`,
      input,
    );
  },

  async toggleRoomMaintenance(
    managerId: string,
    hotelId: string,
    roomId: string,
    nextStatus?: RoomOperationalStatus,
  ): Promise<Room> {
    return httpClient.patch<Room>(
      `/manager/${encodeURIComponent(managerId)}/hotels/${encodeURIComponent(hotelId)}/rooms/${encodeURIComponent(roomId)}/status`,
      { operationalStatus: nextStatus },
    );
  },

  async listManagerBookings(
    managerId: string,
    query?: ManagerBookingsQuery,
  ): Promise<ManagerBooking[]> {
    const params = new URLSearchParams();
    if (query?.hotelId) params.set('hotelId', query.hotelId);
    if (query?.status) params.set('status', query.status);
    if (query?.search) params.set('search', query.search);
    if (query?.guestId) params.set('guestId', query.guestId);
    const qs = params.toString();
    return httpClient.get<ManagerBooking[]>(
      `/manager/${encodeURIComponent(managerId)}/bookings${qs ? `?${qs}` : ''}`,
    );
  },

  async getManagerBooking(managerId: string, bookingId: string): Promise<ManagerBooking> {
    return httpClient.get<ManagerBooking>(
      `/manager/${encodeURIComponent(managerId)}/bookings/${encodeURIComponent(bookingId)}`,
    );
  },

  async confirmBooking(managerId: string, bookingId: string): Promise<ManagerBooking> {
    return httpClient.post<ManagerBooking>(
      `/manager/${encodeURIComponent(managerId)}/bookings/${encodeURIComponent(bookingId)}/confirm`,
    );
  },

  async cancelManagerBooking(managerId: string, bookingId: string): Promise<ManagerBooking> {
    return httpClient.post<ManagerBooking>(
      `/manager/${encodeURIComponent(managerId)}/bookings/${encodeURIComponent(bookingId)}/cancel`,
    );
  },

  async listManagerGuests(managerId: string, search?: string): Promise<ManagerGuestSummary[]> {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return httpClient.get<ManagerGuestSummary[]>(
      `/manager/${encodeURIComponent(managerId)}/guests${qs}`,
    );
  },
};
