import { ApiError } from '@/api/apiError';
import { getDictionary } from '@/i18n';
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
  AdminUserSummary,
  AdminUsersQuery,
  Booking,
  Hotel,
  HotelSignificantChanges,
  ManagerBookingGuest,
  ModerationRequest,
  User,
  UserRole,
} from '@/types';
import { mockBookingsStore } from './mockBookingsStore';
import { mockHotelsStore } from './mockHotelsStore';
import { mockModerationStore } from './mockModerationStore';
import { withDynamicRating } from './mockRatingsStore';
import { hydrateRoomWithBookings, mockRoomsStore } from './mockRoomsStore';
import {
  findById,
  getSessionUser,
  listUsers as listMockUsers,
  toPublicUser,
  updateUser as updateMockUser,
} from './mockUsersStore';
import { applyMockRuntime } from './runtime';

const FIXED_ROLES: readonly UserRole[] = ['CLIENT', 'HOTEL_STAFF', 'ADMIN'];

function assertAdminAccess(): User {
  const actor = getSessionUser();
  if (!actor) {
    throw ApiError.fromStatus(401);
  }
  if (actor.role !== 'ADMIN') {
    throw ApiError.fromStatus(403);
  }
  return actor;
}

function toUserSummary(userId?: string): AdminUserSummary | undefined {
  if (!userId) return undefined;
  const user = findById(userId);
  if (!user) return undefined;
  return {
    id: user.id,
    fullName: user.fullName?.trim() || user.email,
    email: user.email,
    phone: user.phone,
    telegram: user.telegram,
    role: user.role,
    isBlocked: Boolean(user.isBlocked),
  };
}

function buildGuestInfo(userId: string): ManagerBookingGuest {
  const user = findById(userId);
  if (!user) {
    return {
      id: userId,
      fullName: `Guest #${userId.slice(0, 6)}`,
      email: 'guest@roomly.local',
    };
  }
  return {
    id: user.id,
    fullName: user.fullName?.trim() || user.email,
    email: user.email,
    phone: user.phone,
    telegram: user.telegram,
  };
}

function hydrateAdminBooking(booking: Booking): AdminBookingItem {
  const hotel = mockHotelsStore.getById(booking.hotelId);
  const manager = toUserSummary(hotel?.managerId);
  return {
    ...booking,
    guest: buildGuestInfo(booking.userId),
    hotelManagerId: hotel?.managerId,
    hotelManagerName: manager?.fullName,
  };
}

function buildModerationItem(request: ModerationRequest): AdminModerationRequestItem {
  const hotel = mockHotelsStore.getById(request.hotelId);
  return {
    request,
    hotel: hotel ? withDynamicRating(hotel) : undefined,
    manager: toUserSummary(request.managerId),
  };
}

function buildModerationDetails(request: ModerationRequest): AdminModerationRequestDetails {
  const hotel = mockHotelsStore.getById(request.hotelId);
  if (!hotel) {
    throw ApiError.fromStatus(404);
  }
  return {
    request,
    hotel: withDynamicRating(hotel),
    manager: toUserSummary(request.managerId),
    roomsCount: mockRoomsStore.listByHotel(hotel.id).length,
  };
}

function buildAdminHotelDetails(hotel: Hotel): AdminHotelDetails {
  const rooms = mockRoomsStore.listByHotel(hotel.id).map(hydrateRoomWithBookings);
  const bookings = mockBookingsStore
    .list()
    .filter((booking) => booking.hotelId === hotel.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 10)
    .map(hydrateAdminBooking);

  return {
    hotel: withDynamicRating(hotel),
    manager: toUserSummary(hotel.managerId),
    rooms,
    recentBookings: bookings,
    pendingModerationRequest: mockModerationStore.getPendingByHotel(hotel.id),
    latestModerationRequest: mockModerationStore.getLatestByHotel(hotel.id),
  };
}

function countActiveAdmins(): number {
  return listMockUsers().filter((user) => user.role === 'ADMIN' && !user.isBlocked).length;
}

export const adminMockRepository: AdminRepository = {
  async getAdminDashboard(): Promise<AdminDashboardData> {
    await applyMockRuntime({ kind: 'read' });
    assertAdminAccess();

    const hotels = mockHotelsStore.list();
    const moderation = mockModerationStore.list();
    const users = listMockUsers();
    const bookings = mockBookingsStore
      .list()
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const managers = users.filter((u) => u.role === 'HOTEL_STAFF');
    const pendingModeration = moderation
      .filter((req) => req.status === 'pending')
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

    return {
      kpi: {
        hotelsTotal: hotels.length,
        hotelsApproved: hotels.filter((h) => (h.moderationStatus ?? 'approved') === 'approved')
          .length,
        hotelsPendingModeration: hotels.filter(
          (h) => h.moderationStatus === 'pending_moderation',
        ).length,
        hotelsRejected: hotels.filter((h) => h.moderationStatus === 'rejected').length,
        moderationPending: pendingModeration.length,
        moderationTotal: moderation.length,
        usersTotal: users.length,
        usersActive: users.filter((u) => !u.isBlocked).length,
        usersBlocked: users.filter((u) => Boolean(u.isBlocked)).length,
        managersTotal: managers.length,
        managersActive: managers.filter((u) => !u.isBlocked).length,
        bookingsTotal: bookings.length,
        bookingsPending: bookings.filter((b) => b.status === 'pending').length,
        bookingsConfirmed: bookings.filter((b) => b.status === 'confirmed').length,
        bookingsCancelled: bookings.filter((b) => b.status === 'cancelled').length,
      },
      recentPendingModeration: pendingModeration.slice(0, 5).map(buildModerationItem),
      recentBookings: bookings.slice(0, 6).map(hydrateAdminBooking),
    };
  },

  async listAllHotels(query?: AdminHotelsQuery): Promise<AdminHotelItem[]> {
    const { forceEmpty } = await applyMockRuntime({ kind: 'read', allowEmpty: true });
    assertAdminAccess();
    if (forceEmpty) return [];

    const allRooms = mockRoomsStore.list();
    const allBookings = mockBookingsStore.list();

    let items: AdminHotelItem[] = mockHotelsStore
      .list()
      .map((hotel) => {
        const hydrated = withDynamicRating(hotel);
        const rooms = allRooms.filter((r) => r.hotelId === hotel.id);
        const bookings = allBookings.filter((b) => b.hotelId === hotel.id);
        return {
          hotel: hydrated,
          manager: toUserSummary(hotel.managerId),
          roomsCount: rooms.length,
          activeRoomsCount: rooms.filter((r) => r.operationalStatus === 'active').length,
          maintenanceRoomsCount: rooms.filter((r) => r.operationalStatus === 'maintenance').length,
          bookingsCount: bookings.length,
          pendingModerationRequest: mockModerationStore.getPendingByHotel(hotel.id),
        };
      })
      .sort((a, b) => {
        const statusOrder = {
          pending_moderation: 0,
          rejected: 1,
          approved: 2,
        } as const;
        const aRank = statusOrder[a.hotel.moderationStatus ?? 'approved'];
        const bRank = statusOrder[b.hotel.moderationStatus ?? 'approved'];
        if (aRank !== bRank) return aRank - bRank;
        return b.hotel.createdAt.localeCompare(a.hotel.createdAt);
      });

    if (query?.status && query.status !== 'all') {
      items = items.filter(
        (item) => (item.hotel.moderationStatus ?? 'approved') === query.status,
      );
    }

    if (query?.search && query.search.trim()) {
      const needle = query.search.trim().toLowerCase();
      items = items.filter((item) =>
        [
          item.hotel.name,
          item.hotel.city,
          item.hotel.address,
          item.manager?.fullName ?? '',
          item.manager?.email ?? '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(needle),
      );
    }

    return items;
  },

  async getAdminHotelDetails(hotelId: string): Promise<AdminHotelDetails> {
    await applyMockRuntime({ kind: 'read' });
    assertAdminAccess();
    const hotel = mockHotelsStore.getById(hotelId);
    if (!hotel) {
      throw ApiError.fromStatus(404);
    }
    return buildAdminHotelDetails(hotel);
  },

  async assignHotelManager(hotelId: string, managerId: string): Promise<AdminHotelDetails> {
    await applyMockRuntime({ kind: 'write' });
    assertAdminAccess();
    const dict = getDictionary();

    const hotel = mockHotelsStore.getById(hotelId);
    if (!hotel) {
      throw ApiError.fromStatus(404);
    }

    const targetManager = findById(managerId);
    if (!targetManager || targetManager.role !== 'HOTEL_STAFF' || targetManager.isBlocked) {
      throw new ApiError({
        status: 400,
        code: 'INVALID_MANAGER_ASSIGNMENT',
        userMessage: dict.errors.admin.invalidManagerAssignment,
      });
    }

    const updated = mockHotelsStore.update(hotelId, { managerId });
    if (!updated) {
      throw ApiError.fromStatus(404);
    }
    return buildAdminHotelDetails(updated);
  },

  async listUsers(query?: AdminUsersQuery): Promise<AdminUserListItem[]> {
    const { forceEmpty } = await applyMockRuntime({ kind: 'read', allowEmpty: true });
    assertAdminAccess();
    if (forceEmpty) return [];

    const allBookings = mockBookingsStore.list();
    const allHotels = mockHotelsStore.list();

    let items: AdminUserListItem[] = listMockUsers()
      .map((record) => {
        const user = toPublicUser(record);
        return {
          user,
          bookingsCount: allBookings.filter((b) => b.userId === user.id).length,
          hotelsCount: allHotels.filter((h) => h.managerId === user.id).length,
        };
      })
      .sort((a, b) => a.user.createdAt.localeCompare(b.user.createdAt));

    if (query?.role && query.role !== 'all') {
      items = items.filter((item) => item.user.role === query.role);
    }

    if (query?.status && query.status !== 'all') {
      const wantBlocked = query.status === 'blocked';
      items = items.filter((item) => Boolean(item.user.isBlocked) === wantBlocked);
    }

    if (query?.search && query.search.trim()) {
      const needle = query.search.trim().toLowerCase();
      items = items.filter((item) =>
        [
          item.user.fullName ?? '',
          item.user.email,
          item.user.phone ?? '',
          item.user.telegram ?? '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(needle),
      );
    }

    return items;
  },

  async getUserById(userId: string): Promise<AdminUserDetails> {
    await applyMockRuntime({ kind: 'read' });
    assertAdminAccess();

    const record = findById(userId);
    if (!record) {
      throw ApiError.fromStatus(404);
    }

    const user = toPublicUser(record);
    const bookings = mockBookingsStore
      .list()
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const assignedHotels = mockHotelsStore.listByManager(userId).map(withDynamicRating);

    return {
      user,
      stats: {
        bookingsTotal: bookings.length,
        bookingsActive: bookings.filter((b) => b.status !== 'cancelled').length,
        bookingsCancelled: bookings.filter((b) => b.status === 'cancelled').length,
        hotelsCount: assignedHotels.length,
      },
      assignedHotels,
      recentBookings: bookings.slice(0, 10),
    };
  },

  async updateUserRole(userId: string, role: UserRole): Promise<User> {
    await applyMockRuntime({ kind: 'write' });
    const actor = assertAdminAccess();
    const dict = getDictionary();

    if (actor.id === userId) {
      throw new ApiError({
        status: 403,
        code: 'SELF_ROLE_CHANGE_FORBIDDEN',
        userMessage: dict.errors.admin.selfRoleChangeForbidden,
      });
    }

    const target = findById(userId);
    if (!target) {
      throw ApiError.fromStatus(404);
    }

    if (target.role === 'ADMIN' && role !== 'ADMIN' && !target.isBlocked) {
      if (countActiveAdmins() <= 1) {
        throw new ApiError({
          status: 409,
          code: 'LAST_ADMIN_REQUIRED',
          userMessage: dict.errors.admin.lastAdminRequired,
        });
      }
    }

    const updated = updateMockUser(userId, { role });
    if (!updated) {
      throw ApiError.fromStatus(404);
    }
    return toPublicUser(updated);
  },

  async toggleUserBlocked(userId: string, isBlocked: boolean): Promise<User> {
    await applyMockRuntime({ kind: 'write' });
    const actor = assertAdminAccess();
    const dict = getDictionary();

    if (actor.id === userId) {
      throw new ApiError({
        status: 403,
        code: 'SELF_BLOCK_FORBIDDEN',
        userMessage: dict.errors.admin.selfBlockForbidden,
      });
    }

    const target = findById(userId);
    if (!target) {
      throw ApiError.fromStatus(404);
    }

    if (isBlocked && target.role === 'ADMIN' && !target.isBlocked) {
      if (countActiveAdmins() <= 1) {
        throw new ApiError({
          status: 409,
          code: 'LAST_ADMIN_REQUIRED',
          userMessage: dict.errors.admin.lastAdminRequired,
        });
      }
    }

    const updated = updateMockUser(userId, { isBlocked });
    if (!updated) {
      throw ApiError.fromStatus(404);
    }
    return toPublicUser(updated);
  },

  async listManagers(): Promise<AdminManagerItem[]> {
    const { forceEmpty } = await applyMockRuntime({ kind: 'read', allowEmpty: true });
    assertAdminAccess();
    if (forceEmpty) return [];

    const allHotels = mockHotelsStore.list();
    const allBookings = mockBookingsStore.list();

    return listMockUsers()
      .filter((record) => record.role === 'HOTEL_STAFF')
      .map((record) => {
        const user = toPublicUser(record);
        const hotels = allHotels
          .filter((hotel) => hotel.managerId === user.id)
          .map((hotel) => ({
            id: hotel.id,
            name: hotel.name,
            city: hotel.city,
            moderationStatus: hotel.moderationStatus ?? 'approved',
          }));
        const hotelIds = new Set(hotels.map((hotel) => hotel.id));
        const activeBookingsCount = allBookings.filter(
          (booking) => hotelIds.has(booking.hotelId) && booking.status !== 'cancelled',
        ).length;

        return {
          user,
          hotels,
          hotelsCount: hotels.length,
          activeBookingsCount,
        };
      });
  },

  async getRolesOverview(): Promise<AdminRolesOverview> {
    await applyMockRuntime({ kind: 'read' });
    assertAdminAccess();

    const users = listMockUsers();
    const roles = FIXED_ROLES.map((role) => {
      const matching = users.filter((u) => u.role === role);
      return {
        role,
        totalUsers: matching.length,
        activeUsers: matching.filter((u) => !u.isBlocked).length,
        blockedUsers: matching.filter((u) => Boolean(u.isBlocked)).length,
      };
    });

    return {
      roles,
      totalUsers: users.length,
    };
  },

  async listModerationRequests(
    query?: AdminModerationQuery,
  ): Promise<AdminModerationRequestItem[]> {
    const { forceEmpty } = await applyMockRuntime({ kind: 'read', allowEmpty: true });
    assertAdminAccess();
    if (forceEmpty) return [];

    let items = mockModerationStore.list().slice();

    if (query?.status && query.status !== 'all') {
      items = items.filter((req) => req.status === query.status);
    }
    if (query?.type && query.type !== 'all') {
      items = items.filter((req) => req.type === query.type);
    }

    items.sort((a, b) => {
      const rank = { pending: 0, rejected: 1, approved: 2 } as const;
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      return b.submittedAt.localeCompare(a.submittedAt);
    });

    return items.map(buildModerationItem);
  },

  async getModerationRequest(requestId: string): Promise<AdminModerationRequestDetails> {
    await applyMockRuntime({ kind: 'read' });
    assertAdminAccess();

    const request = mockModerationStore.getById(requestId);
    if (!request) {
      throw ApiError.fromStatus(404);
    }
    return buildModerationDetails(request);
  },

  async approveModerationRequest(
    requestId: string,
    comment?: string,
  ): Promise<AdminModerationRequestDetails> {
    await applyMockRuntime({ kind: 'write' });
    assertAdminAccess();
    const dict = getDictionary();

    const request = mockModerationStore.getById(requestId);
    if (!request) {
      throw ApiError.fromStatus(404);
    }
    if (request.status !== 'pending') {
      throw new ApiError({
        status: 409,
        code: 'MODERATION_ALREADY_REVIEWED',
        userMessage: dict.errors.admin.moderationAlreadyReviewed,
      });
    }

    const hotel = mockHotelsStore.getById(request.hotelId);
    if (!hotel) {
      throw ApiError.fromStatus(404);
    }

    const now = new Date().toISOString();
    const trimmedComment = comment?.trim() || undefined;

    if (request.type === 'new_hotel') {
      mockHotelsStore.update(hotel.id, {
        moderationStatus: 'approved',
        moderationComment: undefined,
      });
      const updatedReq = mockModerationStore.update(requestId, {
        status: 'approved',
        reviewedAt: now,
        comment: trimmedComment,
      });
      return buildModerationDetails(updatedReq ?? request);
    }

    const changes = request.proposedChanges ?? {};
    const previousValues: HotelSignificantChanges = {};
    const hotelPatch: Partial<Hotel> = {};

    if (changes.name !== undefined) {
      previousValues.name = hotel.name;
      hotelPatch.name = changes.name;
    }
    if (changes.city !== undefined) {
      previousValues.city = hotel.city;
      hotelPatch.city = changes.city;
    }
    if (changes.district !== undefined) {
      previousValues.district = hotel.district ?? '';
      hotelPatch.district = changes.district.trim() || undefined;
    }
    if (changes.street !== undefined) {
      previousValues.street = hotel.street ?? '';
      hotelPatch.street = changes.street.trim() || undefined;
    }
    if (changes.buildingNumber !== undefined) {
      previousValues.buildingNumber = hotel.buildingNumber ?? '';
      hotelPatch.buildingNumber = changes.buildingNumber.trim() || undefined;
    }
    if (changes.address !== undefined) {
      previousValues.address = hotel.address;
      hotelPatch.address = changes.address;
    }
    if (changes.shortDescription !== undefined) {
      previousValues.shortDescription = hotel.shortDescription;
      hotelPatch.shortDescription = changes.shortDescription;
    }
    if (changes.description !== undefined) {
      previousValues.description = hotel.description;
      hotelPatch.description = changes.description;
    }

    mockHotelsStore.update(hotel.id, hotelPatch);
    const updatedReq = mockModerationStore.update(requestId, {
      status: 'approved',
      reviewedAt: now,
      previousValues,
      comment: trimmedComment,
    });

    return buildModerationDetails(updatedReq ?? request);
  },

  async rejectModerationRequest(
    requestId: string,
    comment: string,
  ): Promise<AdminModerationRequestDetails> {
    await applyMockRuntime({ kind: 'write' });
    assertAdminAccess();
    const dict = getDictionary();

    const trimmedComment = comment.trim();
    if (trimmedComment.length < 5) {
      throw new ApiError({
        status: 400,
        code: 'VALIDATION_ERROR',
        userMessage: dict.errors.admin.rejectionCommentRequired,
      });
    }

    const request = mockModerationStore.getById(requestId);
    if (!request) {
      throw ApiError.fromStatus(404);
    }
    if (request.status !== 'pending') {
      throw new ApiError({
        status: 409,
        code: 'MODERATION_ALREADY_REVIEWED',
        userMessage: dict.errors.admin.moderationAlreadyReviewed,
      });
    }

    const hotel = mockHotelsStore.getById(request.hotelId);
    if (!hotel) {
      throw ApiError.fromStatus(404);
    }

    const now = new Date().toISOString();
    if (request.type === 'new_hotel') {
      mockHotelsStore.update(hotel.id, {
        moderationStatus: 'rejected',
        moderationComment: trimmedComment,
      });
    }

    const updatedReq = mockModerationStore.update(requestId, {
      status: 'rejected',
      reviewedAt: now,
      comment: trimmedComment,
    });

    return buildModerationDetails(updatedReq ?? request);
  },

  async listAllBookings(query?: AdminBookingsQuery): Promise<AdminBookingItem[]> {
    const { forceEmpty } = await applyMockRuntime({ kind: 'read', allowEmpty: true });
    assertAdminAccess();
    if (forceEmpty) return [];

    let items = mockBookingsStore
      .list()
      .map(hydrateAdminBooking)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (query?.hotelId && query.hotelId !== 'all') {
      items = items.filter((item) => item.hotelId === query.hotelId);
    }
    if (query?.status && query.status !== 'all') {
      items = items.filter((item) => item.status === query.status);
    }
    if (query?.search && query.search.trim()) {
      const needle = query.search.trim().toLowerCase();
      items = items.filter((item) =>
        [
          item.code,
          item.hotelName,
          item.roomNumber,
          item.guest.fullName,
          item.guest.email,
          item.guest.phone ?? '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(needle),
      );
    }

    return items;
  },

  async confirmAdminBooking(bookingId: string): Promise<AdminBookingItem> {
    await applyMockRuntime({ kind: 'write' });
    assertAdminAccess();

    const booking = mockBookingsStore.getById(bookingId);
    if (!booking) {
      throw ApiError.fromStatus(404);
    }
    if (booking.status === 'cancelled') {
      throw ApiError.fromStatus(409);
    }
    if (booking.status === 'confirmed') {
      return hydrateAdminBooking(booking);
    }

    const updated = mockBookingsStore.updateStatus(bookingId, 'confirmed');
    if (!updated) {
      throw ApiError.fromStatus(404);
    }
    return hydrateAdminBooking(updated);
  },

  async cancelAdminBooking(bookingId: string): Promise<AdminBookingItem> {
    await applyMockRuntime({ kind: 'write' });
    assertAdminAccess();

    const booking = mockBookingsStore.getById(bookingId);
    if (!booking) {
      throw ApiError.fromStatus(404);
    }
    if (booking.status === 'cancelled') {
      return hydrateAdminBooking(booking);
    }

    const updated = mockBookingsStore.updateStatus(bookingId, 'cancelled');
    if (!updated) {
      throw ApiError.fromStatus(404);
    }
    return hydrateAdminBooking(updated);
  },
};
