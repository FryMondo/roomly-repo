import { httpClient } from '@/api/httpClient';
import type { AdminRepository } from '@/services/contracts';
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
  User,
  UserRole,
} from '@/types';

export const adminApiRepository: AdminRepository = {
  async getAdminDashboard(): Promise<AdminDashboardData> {
    return httpClient.get<AdminDashboardData>('/admin/dashboard');
  },

  async listAllHotels(query?: AdminHotelsQuery): Promise<AdminHotelItem[]> {
    const params = new URLSearchParams();
    if (query?.status) params.set('status', query.status);
    if (query?.search) params.set('search', query.search);
    const qs = params.toString();
    return httpClient.get<AdminHotelItem[]>(`/admin/hotels${qs ? `?${qs}` : ''}`);
  },

  async getAdminHotelDetails(hotelId: string): Promise<AdminHotelDetails> {
    return httpClient.get<AdminHotelDetails>(`/admin/hotels/${encodeURIComponent(hotelId)}`);
  },

  async assignHotelManager(hotelId: string, managerId: string): Promise<AdminHotelDetails> {
    return httpClient.patch<AdminHotelDetails>(
      `/admin/hotels/${encodeURIComponent(hotelId)}/manager`,
      { managerId },
    );
  },

  async listUsers(query?: AdminUsersQuery): Promise<AdminUserListItem[]> {
    const params = new URLSearchParams();
    if (query?.search) params.set('search', query.search);
    if (query?.role) params.set('role', query.role);
    if (query?.status) params.set('status', query.status);
    const qs = params.toString();
    return httpClient.get<AdminUserListItem[]>(`/admin/users${qs ? `?${qs}` : ''}`);
  },

  async getUserById(userId: string): Promise<AdminUserDetails> {
    return httpClient.get<AdminUserDetails>(`/admin/users/${encodeURIComponent(userId)}`);
  },

  async updateUserRole(userId: string, role: UserRole): Promise<User> {
    return httpClient.patch<User>(`/admin/users/${encodeURIComponent(userId)}/role`, { role });
  },

  async toggleUserBlocked(userId: string, isBlocked: boolean): Promise<User> {
    return httpClient.patch<User>(`/admin/users/${encodeURIComponent(userId)}/block`, {
      isBlocked,
    });
  },

  async listManagers(): Promise<AdminManagerItem[]> {
    return httpClient.get<AdminManagerItem[]>('/admin/managers');
  },

  async getRolesOverview(): Promise<AdminRolesOverview> {
    return httpClient.get<AdminRolesOverview>('/admin/roles');
  },

  async listModerationRequests(
    query?: AdminModerationQuery,
  ): Promise<AdminModerationRequestItem[]> {
    const params = new URLSearchParams();
    if (query?.status) params.set('status', query.status);
    if (query?.type) params.set('type', query.type);
    const qs = params.toString();
    return httpClient.get<AdminModerationRequestItem[]>(
      `/admin/moderation${qs ? `?${qs}` : ''}`,
    );
  },

  async getModerationRequest(requestId: string): Promise<AdminModerationRequestDetails> {
    return httpClient.get<AdminModerationRequestDetails>(
      `/admin/moderation/${encodeURIComponent(requestId)}`,
    );
  },

  async approveModerationRequest(
    requestId: string,
    comment?: string,
  ): Promise<AdminModerationRequestDetails> {
    return httpClient.post<AdminModerationRequestDetails>(
      `/admin/moderation/${encodeURIComponent(requestId)}/approve`,
      comment ? { comment } : undefined,
    );
  },

  async rejectModerationRequest(
    requestId: string,
    comment: string,
  ): Promise<AdminModerationRequestDetails> {
    return httpClient.post<AdminModerationRequestDetails>(
      `/admin/moderation/${encodeURIComponent(requestId)}/reject`,
      { comment },
    );
  },

  async listAllBookings(query?: AdminBookingsQuery): Promise<AdminBookingItem[]> {
    const params = new URLSearchParams();
    if (query?.hotelId) params.set('hotelId', query.hotelId);
    if (query?.status) params.set('status', query.status);
    if (query?.search) params.set('search', query.search);
    const qs = params.toString();
    return httpClient.get<AdminBookingItem[]>(`/admin/bookings${qs ? `?${qs}` : ''}`);
  },

  async confirmAdminBooking(bookingId: string): Promise<AdminBookingItem> {
    return httpClient.post<AdminBookingItem>(
      `/admin/bookings/${encodeURIComponent(bookingId)}/confirm`,
    );
  },

  async cancelAdminBooking(bookingId: string): Promise<AdminBookingItem> {
    return httpClient.post<AdminBookingItem>(
      `/admin/bookings/${encodeURIComponent(bookingId)}/cancel`,
    );
  },
};
