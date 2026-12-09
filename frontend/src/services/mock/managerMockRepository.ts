import { ApiError } from '@/api/apiError';
import { getDictionary } from '@/i18n';
import type { ManagerRepository } from '@/services/contracts';
import type {
  Booking,
  CreateHotelInput,
  CreateRoomInput,
  Hotel,
  HotelContacts,
  HotelPhotoInput,
  HotelSignificantChanges,
  ManagerBooking,
  ManagerBookingGuest,
  ManagerBookingsQuery,
  ManagerDashboardData,
  ManagerGuestSummary,
  ManagerHotelDetails,
  ManagerHotelItem,
  MediaImage,
  ModerationRequest,
  Room,
  RoomOperationalStatus,
  UpdateHotelInput,
  UpdateHotelResult,
  UpdateRoomInput,
  User,
} from '@/types';
import { mockBookingsStore } from './mockBookingsStore';
import { mockHotelsStore } from './mockHotelsStore';
import { mockModerationStore } from './mockModerationStore';
import { withDynamicRating } from './mockRatingsStore';
import { hydrateRoomWithBookings, mockRoomsStore } from './mockRoomsStore';
import { createUuid, findById, getSessionUser } from './mockUsersStore';
import { applyMockRuntime } from './runtime';

function assertManagerAccess(effectiveManagerId: string): User {
  const actor = getSessionUser();
  if (!actor) {
    throw ApiError.fromStatus(401);
  }
  if (!effectiveManagerId) {
    throw ApiError.fromStatus(403);
  }
  if (actor.role === 'ADMIN') {
    const targetManager = findById(effectiveManagerId);
    if (!targetManager) {
      throw ApiError.fromStatus(404);
    }
    return actor;
  }
  if (actor.role === 'HOTEL_STAFF' && actor.id === effectiveManagerId) {
    return actor;
  }
  throw ApiError.fromStatus(403);
}

function assertOwnedHotel(effectiveManagerId: string, hotelId: string): Hotel {
  const hotel = mockHotelsStore.getById(hotelId);
  if (!hotel) {
    throw ApiError.fromStatus(404);
  }
  if (hotel.managerId !== effectiveManagerId) {
    throw ApiError.fromStatus(403);
  }
  return hotel;
}

function assertOwnedBooking(
  effectiveManagerId: string,
  bookingId: string,
): { booking: Booking; hotel: Hotel } {
  const booking = mockBookingsStore.getById(bookingId);
  if (!booking) {
    throw ApiError.fromStatus(404);
  }
  const hotel = assertOwnedHotel(effectiveManagerId, booking.hotelId);
  return { booking, hotel };
}

function buildHotelAddress(input: {
  city: string;
  street?: string;
  buildingNumber?: string;
}): string {
  const city = input.city.trim();
  const street = input.street?.trim() ?? '';
  const building = input.buildingNumber?.trim() ?? '';

  const parts: string[] = [];
  if (city) parts.push(`м. ${city}`);
  if (street) parts.push(`вул. ${street}`);
  if (building) parts.push(`буд. ${building}`);
  return parts.join(', ');
}

function sanitizeContacts(contacts?: HotelContacts): HotelContacts | undefined {
  if (!contacts) return undefined;
  const cleaned: HotelContacts = {
    phone: contacts.phone?.trim() || undefined,
    email: contacts.email?.trim() || undefined,
    website: contacts.website?.trim() || undefined,
    instagram: contacts.instagram?.trim() || undefined,
    facebook: contacts.facebook?.trim() || undefined,
    telegram: contacts.telegram?.trim() || undefined,
  };

  const hasAny = Object.values(cleaned).some(Boolean);
  return hasAny ? cleaned : undefined;
}

function buildMediaImages(
  photos: HotelPhotoInput[],
  fallbackAltPrefix: string,
  idPrefix: string,
): MediaImage[] {
  return photos
    .map((photo) => ({
      url: photo.url.trim(),
      alt: photo.alt?.trim() || '',
    }))
    .filter((photo) => photo.url.length > 0)
    .map((photo, index) => ({
      id: `${idPrefix}-img-${index + 1}-${createUuid().slice(0, 4)}`,
      url: photo.url,
      alt: photo.alt || `${fallbackAltPrefix} (${index + 1})`,
      order: index + 1,
      isCover: index === 0,
    }));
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

function hydrateManagerBooking(booking: Booking): ManagerBooking {
  return {
    ...booking,
    guest: buildGuestInfo(booking.userId),
  };
}

function collectSignificantChanges(
  current: Hotel,
  input: UpdateHotelInput,
): HotelSignificantChanges {
  const nextAddress = buildHotelAddress({
    city: input.city,
    street: input.street,
    buildingNumber: input.buildingNumber,
  });

  const changes: HotelSignificantChanges = {};
  const nextName = input.name.trim();
  const nextCity = input.city.trim();
  const nextDistrict = input.district?.trim() || undefined;
  const nextStreet = input.street?.trim() || undefined;
  const nextBuilding = input.buildingNumber?.trim() || undefined;
  const nextShortDesc = input.shortDescription.trim();
  const nextDesc = input.description.trim();

  if (nextName !== current.name.trim()) changes.name = nextName;
  if (nextCity !== current.city.trim()) changes.city = nextCity;
  if ((nextDistrict ?? '') !== (current.district?.trim() ?? '')) {
    changes.district = nextDistrict ?? '';
  }
  if ((nextStreet ?? '') !== (current.street?.trim() ?? '')) {
    changes.street = nextStreet ?? '';
  }
  if ((nextBuilding ?? '') !== (current.buildingNumber?.trim() ?? '')) {
    changes.buildingNumber = nextBuilding ?? '';
  }
  if (nextAddress !== current.address.trim()) changes.address = nextAddress;
  if (nextShortDesc !== current.shortDescription.trim()) {
    changes.shortDescription = nextShortDesc;
  }
  if (nextDesc !== current.description.trim()) changes.description = nextDesc;

  return changes;
}

export const managerMockRepository: ManagerRepository = {
  async listManagerDashboard(managerId: string): Promise<ManagerDashboardData> {
    await applyMockRuntime({ kind: 'read' });
    assertManagerAccess(managerId);

    const hotels = mockHotelsStore.listByManager(managerId);
    const hotelIds = new Set(hotels.map((hotel) => hotel.id));

    const rooms = mockRoomsStore.list().filter((room) => hotelIds.has(room.hotelId));
    const bookings = mockBookingsStore
      .list()
      .filter((booking) => hotelIds.has(booking.hotelId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      managerId,
      kpi: {
        hotelsTotal: hotels.length,
        hotelsApproved: hotels.filter((h) => (h.moderationStatus ?? 'approved') === 'approved').length,
        hotelsPendingModeration: hotels.filter((h) => h.moderationStatus === 'pending_moderation').length,
        hotelsRejected: hotels.filter((h) => h.moderationStatus === 'rejected').length,
        roomsActive: rooms.filter((r) => r.operationalStatus === 'active').length,
        roomsMaintenance: rooms.filter((r) => r.operationalStatus === 'maintenance').length,
        bookingsPending: bookings.filter((b) => b.status === 'pending').length,
        bookingsConfirmed: bookings.filter((b) => b.status === 'confirmed').length,
        bookingsCancelled: bookings.filter((b) => b.status === 'cancelled').length,
      },
      recentBookings: bookings.slice(0, 6).map(hydrateManagerBooking),
    };
  },

  async listManagerHotels(managerId: string): Promise<ManagerHotelItem[]> {
    const { forceEmpty } = await applyMockRuntime({ kind: 'read', allowEmpty: true });
    assertManagerAccess(managerId);
    if (forceEmpty) return [];

    const hotels = mockHotelsStore.listByManager(managerId);
    const allRooms = mockRoomsStore.list();

    return hotels.map((hotel) => {
      const hydrated = withDynamicRating(hotel);
      const rooms = allRooms.filter((room) => room.hotelId === hotel.id);
      return {
        hotel: hydrated,
        roomsCount: rooms.length,
        activeRoomsCount: rooms.filter((room) => room.operationalStatus === 'active').length,
        maintenanceRoomsCount: rooms.filter((room) => room.operationalStatus === 'maintenance').length,
        pendingModerationRequest: mockModerationStore.getPendingByHotel(hotel.id),
      };
    });
  },

  async getManagerHotel(managerId: string, hotelId: string): Promise<ManagerHotelDetails> {
    await applyMockRuntime({ kind: 'read' });
    assertManagerAccess(managerId);
    const hotel = assertOwnedHotel(managerId, hotelId);
    const rooms = mockRoomsStore.listByHotel(hotel.id);

    return {
      hotel: withDynamicRating(hotel),
      roomsCount: rooms.length,
      activeRoomsCount: rooms.filter((room) => room.operationalStatus === 'active').length,
      maintenanceRoomsCount: rooms.filter((room) => room.operationalStatus === 'maintenance').length,
      pendingModerationRequest: mockModerationStore.getPendingByHotel(hotel.id),
      latestModerationRequest: mockModerationStore.getLatestByHotel(hotel.id),
    };
  },

  async createHotel(managerId: string, input: CreateHotelInput): Promise<Hotel> {
    await applyMockRuntime({ kind: 'write' });
    assertManagerAccess(managerId);

    const id = `hotel-${createUuid().slice(0, 8)}`;
    const now = new Date().toISOString();
    const images = buildMediaImages(input.images, input.name.trim(), id);

    const hotel: Hotel = {
      id,
      name: input.name.trim(),
      city: input.city.trim(),
      district: input.district?.trim() || undefined,
      street: input.street?.trim() || undefined,
      buildingNumber: input.buildingNumber?.trim() || undefined,
      address: buildHotelAddress({
        city: input.city,
        street: input.street,
        buildingNumber: input.buildingNumber,
      }),
      shortDescription: input.shortDescription.trim(),
      description: input.description.trim(),
      coverImageUrl: images[0]?.url,
      images,
      amenities: { ...input.amenities },
      contacts: sanitizeContacts(input.contacts),
      managerId,
      moderationStatus: 'pending_moderation',
      createdAt: now,
    };

    mockHotelsStore.create(hotel);
    mockModerationStore.create({
      id: `mod-${createUuid().slice(0, 8)}`,
      hotelId: hotel.id,
      hotelName: hotel.name,
      managerId,
      type: 'new_hotel',
      status: 'pending',
      submittedAt: now,
    });

    return hotel;
  },

  async updateHotel(
    managerId: string,
    hotelId: string,
    input: UpdateHotelInput,
  ): Promise<UpdateHotelResult> {
    await applyMockRuntime({ kind: 'write' });
    assertManagerAccess(managerId);
    const current = assertOwnedHotel(managerId, hotelId);

    const images = buildMediaImages(input.images, input.name.trim(), current.id);
    const minorPatch: Partial<Hotel> = {
      contacts: sanitizeContacts(input.contacts),
      amenities: { ...input.amenities },
      images,
      coverImageUrl: images[0]?.url,
    };

    const currentStatus = current.moderationStatus ?? 'approved';

    if (currentStatus === 'approved') {
      const significantChanges = collectSignificantChanges(current, input);
      const hasSignificant = Object.keys(significantChanges).length > 0;
      const updated = mockHotelsStore.update(hotelId, minorPatch) ?? current;

      if (hasSignificant) {
        const moderationRequest = mockModerationStore.upsertHotelUpdate({
          hotelId: current.id,
          hotelName: significantChanges.name ?? current.name,
          managerId,
          proposedChanges: significantChanges,
        });
        return {
          hotel: withDynamicRating(updated),
          sentToModeration: true,
          moderationRequest,
        };
      }

      return {
        hotel: withDynamicRating(updated),
        sentToModeration: false,
      };
    }

    const fullPatch: Partial<Hotel> = {
      ...minorPatch,
      name: input.name.trim(),
      city: input.city.trim(),
      district: input.district?.trim() || undefined,
      street: input.street?.trim() || undefined,
      buildingNumber: input.buildingNumber?.trim() || undefined,
      address: buildHotelAddress({
        city: input.city,
        street: input.street,
        buildingNumber: input.buildingNumber,
      }),
      shortDescription: input.shortDescription.trim(),
      description: input.description.trim(),
    };

    if (currentStatus === 'rejected') {
      fullPatch.moderationStatus = 'pending_moderation';
      fullPatch.moderationComment = undefined;
    }

    const updated = mockHotelsStore.update(hotelId, fullPatch) ?? current;

    if (currentStatus === 'rejected') {
      const request: ModerationRequest = {
        id: `mod-${createUuid().slice(0, 8)}`,
        hotelId: updated.id,
        hotelName: updated.name,
        managerId,
        type: 'new_hotel',
        status: 'pending',
        submittedAt: new Date().toISOString(),
      };
      mockModerationStore.create(request);
      return {
        hotel: withDynamicRating(updated),
        sentToModeration: true,
        moderationRequest: request,
      };
    }

    mockModerationStore.syncPendingNewHotelName(updated.id, updated.name);
    return {
      hotel: withDynamicRating(updated),
      sentToModeration: false,
    };
  },

  async listManagerRooms(managerId: string, hotelId: string): Promise<Room[]> {
    const { forceEmpty } = await applyMockRuntime({ kind: 'read', allowEmpty: true });
    assertManagerAccess(managerId);
    assertOwnedHotel(managerId, hotelId);
    if (forceEmpty) return [];

    return mockRoomsStore.listByHotel(hotelId).map(hydrateRoomWithBookings);
  },

  async createRoom(managerId: string, hotelId: string, input: CreateRoomInput): Promise<Room> {
    await applyMockRuntime({ kind: 'write' });
    assertManagerAccess(managerId);
    assertOwnedHotel(managerId, hotelId);

    const dict = getDictionary();
    const roomNumber = input.roomNumber.trim();
    if (mockRoomsStore.findByHotelAndNumber(hotelId, roomNumber)) {
      throw new ApiError({
        status: 409,
        code: 'ROOM_NUMBER_TAKEN',
        userMessage: dict.cabinets.manager.rooms.errors.duplicateNumber,
      });
    }

    const id = `room-${createUuid().slice(0, 8)}`;
    const images = buildMediaImages(
      input.images,
      `${input.roomType} №${roomNumber}`,
      id,
    );

    const room: Room = {
      id,
      hotelId,
      roomNumber,
      roomType: input.roomType.trim() || 'Standard',
      pricePerNight: Math.round(input.pricePerNight),
      capacity: Math.round(input.capacity),
      areaSqm: input.areaSqm ? Math.round(input.areaSqm) : undefined,
      description: input.description?.trim() || undefined,
      images,
      amenities: { ...input.amenities },
      operationalStatus: input.operationalStatus,
      bookedPeriods: [],
    };

    mockRoomsStore.create(room);
    return hydrateRoomWithBookings(room);
  },

  async updateRoom(
    managerId: string,
    hotelId: string,
    roomId: string,
    input: UpdateRoomInput,
  ): Promise<Room> {
    await applyMockRuntime({ kind: 'write' });
    assertManagerAccess(managerId);
    assertOwnedHotel(managerId, hotelId);

    const existing = mockRoomsStore.getById(roomId);
    if (!existing || existing.hotelId !== hotelId) {
      throw ApiError.fromStatus(404);
    }

    const dict = getDictionary();
    const roomNumber = input.roomNumber.trim();
    if (mockRoomsStore.findByHotelAndNumber(hotelId, roomNumber, roomId)) {
      throw new ApiError({
        status: 409,
        code: 'ROOM_NUMBER_TAKEN',
        userMessage: dict.cabinets.manager.rooms.errors.duplicateNumber,
      });
    }

    const images = buildMediaImages(
      input.images,
      `${input.roomType} №${roomNumber}`,
      roomId,
    );

    const updated = mockRoomsStore.update(roomId, {
      roomNumber,
      roomType: input.roomType.trim() || 'Standard',
      pricePerNight: Math.round(input.pricePerNight),
      capacity: Math.round(input.capacity),
      areaSqm: input.areaSqm ? Math.round(input.areaSqm) : undefined,
      description: input.description?.trim() || undefined,
      images,
      amenities: { ...input.amenities },
      operationalStatus: input.operationalStatus,
    });

    if (!updated) {
      throw ApiError.fromStatus(404);
    }
    return hydrateRoomWithBookings(updated);
  },

  async toggleRoomMaintenance(
    managerId: string,
    hotelId: string,
    roomId: string,
    nextStatus?: RoomOperationalStatus,
  ): Promise<Room> {
    await applyMockRuntime({ kind: 'write' });
    assertManagerAccess(managerId);
    assertOwnedHotel(managerId, hotelId);

    const existing = mockRoomsStore.getById(roomId);
    if (!existing || existing.hotelId !== hotelId) {
      throw ApiError.fromStatus(404);
    }

    const targetStatus: RoomOperationalStatus =
      nextStatus ?? (existing.operationalStatus === 'active' ? 'maintenance' : 'active');
    const updated = mockRoomsStore.setOperationalStatus(roomId, targetStatus);
    if (!updated) {
      throw ApiError.fromStatus(404);
    }
    return hydrateRoomWithBookings(updated);
  },

  async listManagerBookings(
    managerId: string,
    query?: ManagerBookingsQuery,
  ): Promise<ManagerBooking[]> {
    const { forceEmpty } = await applyMockRuntime({ kind: 'read', allowEmpty: true });
    assertManagerAccess(managerId);
    if (forceEmpty) return [];

    const ownedHotelIds = new Set(
      mockHotelsStore.listByManager(managerId).map((hotel) => hotel.id),
    );

    let items = mockBookingsStore
      .list()
      .filter((booking) => ownedHotelIds.has(booking.hotelId))
      .map(hydrateManagerBooking)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (query?.hotelId && query.hotelId !== 'all') {
      items = items.filter((item) => item.hotelId === query.hotelId);
    }
    if (query?.status && query.status !== 'all') {
      items = items.filter((item) => item.status === query.status);
    }
    if (query?.guestId) {
      items = items.filter((item) => item.userId === query.guestId);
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

  async getManagerBooking(managerId: string, bookingId: string): Promise<ManagerBooking> {
    await applyMockRuntime({ kind: 'read' });
    assertManagerAccess(managerId);
    const { booking } = assertOwnedBooking(managerId, bookingId);
    return hydrateManagerBooking(booking);
  },

  async confirmBooking(managerId: string, bookingId: string): Promise<ManagerBooking> {
    await applyMockRuntime({ kind: 'write' });
    assertManagerAccess(managerId);
    const { booking } = assertOwnedBooking(managerId, bookingId);

    if (booking.status === 'cancelled') {
      throw ApiError.fromStatus(409);
    }
    if (booking.status === 'confirmed') {
      return hydrateManagerBooking(booking);
    }

    const updated = mockBookingsStore.updateStatus(bookingId, 'confirmed');
    if (!updated) {
      throw ApiError.fromStatus(404);
    }
    return hydrateManagerBooking(updated);
  },

  async cancelManagerBooking(managerId: string, bookingId: string): Promise<ManagerBooking> {
    await applyMockRuntime({ kind: 'write' });
    assertManagerAccess(managerId);
    const { booking } = assertOwnedBooking(managerId, bookingId);

    if (booking.status === 'cancelled') {
      return hydrateManagerBooking(booking);
    }

    const updated = mockBookingsStore.updateStatus(bookingId, 'cancelled');
    if (!updated) {
      throw ApiError.fromStatus(404);
    }
    return hydrateManagerBooking(updated);
  },

  async listManagerGuests(managerId: string, search?: string): Promise<ManagerGuestSummary[]> {
    const { forceEmpty } = await applyMockRuntime({ kind: 'read', allowEmpty: true });
    assertManagerAccess(managerId);
    if (forceEmpty) return [];

    const ownedHotelIds = new Set(
      mockHotelsStore.listByManager(managerId).map((hotel) => hotel.id),
    );
    const bookings = mockBookingsStore
      .list()
      .filter((booking) => ownedHotelIds.has(booking.hotelId));

    const map = new Map<
      string,
      {
        guest: ManagerBookingGuest;
        bookingsCount: number;
        activeBookingsCount: number;
        lastCheckIn: string;
        hotelNames: Set<string>;
      }
    >();

    for (const booking of bookings) {
      const existing = map.get(booking.userId);
      const isActive = booking.status !== 'cancelled';
      if (!existing) {
        map.set(booking.userId, {
          guest: buildGuestInfo(booking.userId),
          bookingsCount: 1,
          activeBookingsCount: isActive ? 1 : 0,
          lastCheckIn: booking.checkIn,
          hotelNames: new Set([booking.hotelName]),
        });
      } else {
        existing.bookingsCount += 1;
        if (isActive) existing.activeBookingsCount += 1;
        if (booking.checkIn > existing.lastCheckIn) {
          existing.lastCheckIn = booking.checkIn;
        }
        existing.hotelNames.add(booking.hotelName);
      }
    }

    let guests: ManagerGuestSummary[] = Array.from(map.values())
      .map((entry) => ({
        userId: entry.guest.id,
        fullName: entry.guest.fullName,
        email: entry.guest.email,
        phone: entry.guest.phone,
        telegram: entry.guest.telegram,
        bookingsCount: entry.bookingsCount,
        activeBookingsCount: entry.activeBookingsCount,
        lastCheckIn: entry.lastCheckIn,
        hotelNames: Array.from(entry.hotelNames),
      }))
      .sort((a, b) => b.lastCheckIn.localeCompare(a.lastCheckIn));

    if (search && search.trim()) {
      const needle = search.trim().toLowerCase();
      guests = guests.filter((item) =>
        [item.fullName, item.email, item.phone ?? '', item.telegram ?? '']
          .join(' ')
          .toLowerCase()
          .includes(needle),
      );
    }

    return guests;
  },
};
