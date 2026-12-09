import { describe, expect, it } from 'vitest';
import { authMockRepository, switchMockDemoRole } from '@/services/mock/authMockRepository';
import { bookingMockRepository } from '@/services/mock/bookingMockRepository';
import { hotelMockRepository } from '@/services/mock/hotelMockRepository';
import { addDaysToIso, getTodayInTimezone } from '@/utils/stayDates';

function futureIso(offsetDays: number): string {
  return addDaysToIso(getTodayInTimezone(), offsetDays);
}

describe('bookingMockRepository and hotelMockRepository', () => {
  it('isolates bookings by userId for listMyBookings, getById, and cancel', async () => {
    const firstUser = await authMockRepository.signUp({
      fullName: 'Клієнт Один',
      email: 'client.one@roomly.test',
      phone: '0671002001',
      password: 'Password123',
    });

    const created = await bookingMockRepository.create({
      hotelId: 'hotel-1',
      roomId: 'room-101',
      checkIn: futureIso(60),
      checkOut: futureIso(63),
      guests: 2,
    });

    expect(created.userId).toBe(firstUser.user.id);
    expect(created.nights).toBe(3);
    expect(created.totalPrice).toBe(3 * created.pricePerNight);

    const ownList = await bookingMockRepository.listMyBookings();
    expect(ownList.map((item) => item.id)).toEqual([created.id]);

    // Switch to a second independent client
    await authMockRepository.signUp({
      fullName: 'Клієнт Два',
      email: 'client.two@roomly.test',
      phone: '0671002002',
      password: 'Password123',
    });

    expect(await bookingMockRepository.listMyBookings()).toEqual([]);
    await expect(bookingMockRepository.getById(created.id)).rejects.toMatchObject({ status: 403 });
    await expect(bookingMockRepository.cancel(created.id)).rejects.toMatchObject({ status: 403 });
  });

  it('prevents overbooking on overlapping dates (409) while allowing back-to-back stays', async () => {
    switchMockDemoRole('CLIENT');

    const checkIn = futureIso(70);
    const checkOut = futureIso(74);

    await bookingMockRepository.create({
      hotelId: 'hotel-1',
      roomId: 'room-101',
      checkIn,
      checkOut,
      guests: 2,
    });

    // Overlapping range must fail with 409 Conflict
    await expect(
      bookingMockRepository.create({
        hotelId: 'hotel-1',
        roomId: 'room-101',
        checkIn: futureIso(73),
        checkOut: futureIso(76),
        guests: 1,
      }),
    ).rejects.toMatchObject({ status: 409 });

    // Adjacent checkout == checkIn must succeed
    const adjacent = await bookingMockRepository.create({
      hotelId: 'hotel-1',
      roomId: 'room-101',
      checkIn: checkOut,
      checkOut: futureIso(77),
      guests: 2,
    });
    expect(adjacent.checkIn).toBe(checkOut);
    expect(adjacent.nights).toBe(3);
  });

  it('forbids booking a room in maintenance status with 409', async () => {
    switchMockDemoRole('CLIENT');

    // room-105 in hotel-1 is seeded with operationalStatus: 'maintenance'
    await expect(
      bookingMockRepository.create({
        hotelId: 'hotel-1',
        roomId: 'room-105',
        checkIn: futureIso(80),
        checkOut: futureIso(82),
        guests: 1,
      }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it('cancels a booking and releases its dates for a new reservation', async () => {
    switchMockDemoRole('CLIENT');

    const checkIn = futureIso(90);
    const checkOut = futureIso(93);

    const created = await bookingMockRepository.create({
      hotelId: 'hotel-1',
      roomId: 'room-102',
      checkIn,
      checkOut,
      guests: 2,
    });

    const cancelled = await bookingMockRepository.cancel(created.id);
    expect(cancelled.status).toBe('cancelled');

    // Dates are now free again
    const rebooked = await bookingMockRepository.create({
      hotelId: 'hotel-1',
      roomId: 'room-102',
      checkIn,
      checkOut,
      guests: 2,
    });
    expect(rebooked.id).not.toBe(created.id);
    expect(rebooked.status).toBe('pending');
  });

  it('creates/updates dynamic hotel ratings (1-5) and recalculates catalog average without double counting', async () => {
    // hotel-5 (Бутик-готель Поділ) is seeded without initial rating or reviewsCount
    const initialHotel = await hotelMockRepository.getById('hotel-5');
    expect(initialHotel.rating).toBeUndefined();

    // User 1 rates 4 -> rating 4, reviewsCount 1
    await authMockRepository.signUp({
      fullName: 'Оцінювач Один',
      email: 'rater1@roomly.test',
      phone: '0672003001',
      password: 'Password123',
    });
    const firstRating = await hotelMockRepository.rateHotel('hotel-5', 4);
    expect(firstRating).toEqual({
      hotelId: 'hotel-5',
      rating: 4,
      reviewsCount: 1,
      myScore: 4,
    });
    expect(await hotelMockRepository.getMyRating('hotel-5')).toBe(4);

    // Same user updates score to 5 -> rating 5, reviewsCount still 1
    const updatedRating = await hotelMockRepository.rateHotel('hotel-5', 5);
    expect(updatedRating).toEqual({
      hotelId: 'hotel-5',
      rating: 5,
      reviewsCount: 1,
      myScore: 5,
    });

    // User 2 rates 3 -> average (5 + 3) / 2 = 4, reviewsCount 2, reflected in catalog
    await authMockRepository.signUp({
      fullName: 'Оцінювач Два',
      email: 'rater2@roomly.test',
      phone: '0672003002',
      password: 'Password123',
    });
    const secondRating = await hotelMockRepository.rateHotel('hotel-5', 3);
    expect(secondRating).toEqual({
      hotelId: 'hotel-5',
      rating: 4,
      reviewsCount: 2,
      myScore: 3,
    });

    const catalog = await hotelMockRepository.listCatalog({ pageSize: 20 });
    const catalogEntry = catalog.items.find((item) => item.hotel.id === 'hotel-5');
    expect(catalogEntry?.hotel.rating).toBe(4);
    expect(catalogEntry?.hotel.reviewsCount).toBe(2);
  });

  it('enforces authentication (401) and integer 1-5 bounds (400) on rateHotel', async () => {
    await expect(hotelMockRepository.rateHotel('hotel-1', 5)).rejects.toMatchObject({
      status: 401,
    });

    switchMockDemoRole('CLIENT');
    await expect(hotelMockRepository.rateHotel('hotel-1', 0)).rejects.toMatchObject({
      status: 400,
    });
    await expect(hotelMockRepository.rateHotel('hotel-1', 6)).rejects.toMatchObject({
      status: 400,
    });
    await expect(hotelMockRepository.rateHotel('hotel-1', 4.5)).rejects.toMatchObject({
      status: 400,
    });
  });
});
