import { describe, expect, it } from 'vitest';
import { getDictionary } from '@/i18n';
import type { Room } from '@/types';
import { createLoginSchema, createRegisterSchema } from '@/utils/authValidation';
import {
  formatPhoneDisplay,
  isValidPhone,
  normalizeEmail,
  normalizePhone,
  normalizeTelegram,
} from '@/utils/phone';
import { sanitizeReturnTo } from '@/utils/returnTo';
import { createBookingFormSchema } from '@/utils/validation';

const dict = getDictionary('uk');

describe('phone, auth validation, booking validation, and returnTo security', () => {
  it('normalizes and validates Ukrainian and international phone numbers', () => {
    expect(normalizePhone('067 123-45-67')).toBe('+380671234567');
    expect(normalizePhone('380507654321')).toBe('+380507654321');
    expect(normalizePhone(' +380 (93) 205-14-77 ')).toBe('+380932051477');
    expect(normalizePhone('   ')).toBe('');

    expect(isValidPhone('+380671234567')).toBe(true);
    expect(isValidPhone('+38067123')).toBe(false);
    expect(isValidPhone('+38067123456789')).toBe(false);
    expect(isValidPhone('+48501234567')).toBe(true);
    expect(isValidPhone('')).toBe(false);
  });

  it('formats Ukrainian display phones and normalizes emails and Telegram handles', () => {
    expect(formatPhoneDisplay('0671234567')).toBe('+380 67 123 45 67');
    expect(formatPhoneDisplay(undefined)).toBe('');
    expect(normalizeEmail('  User.Name@Roomly.UA  ')).toBe('user.name@roomly.ua');
    expect(normalizeTelegram('roomly_guest')).toBe('@roomly_guest');
    expect(normalizeTelegram('  @roomly_guest  ')).toBe('@roomly_guest');
    expect(normalizeTelegram('   ')).toBeUndefined();
  });

  it('validates registration credentials (email, phone, password strength, confirmation)', () => {
    const schema = createRegisterSchema(dict);

    const valid = schema.safeParse({
      fullName: 'Оксана Шевченко',
      email: 'oksana@roomly.ua',
      phone: '067 111 22 33',
      password: 'Password1',
      confirmPassword: 'Password1',
    });
    expect(valid.success).toBe(true);

    // Weak password (no digits), invalid email, mismatched confirmPassword
    const invalid = schema.safeParse({
      fullName: 'О',
      email: 'not-an-email',
      phone: '12345',
      password: 'onlyletters',
      confirmPassword: 'Password1',
    });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      const fields = new Set(invalid.error.issues.map((issue) => issue.path[0]));
      expect(fields).toEqual(new Set(['fullName', 'email', 'phone', 'password', 'confirmPassword']));
    }
  });

  it('validates login identifier accepting both email and Ukrainian phone numbers', () => {
    const schema = createLoginSchema(dict);

    expect(schema.safeParse({ identifier: 'client@roomly.local', password: 'secret' }).success).toBe(
      true,
    );
    expect(schema.safeParse({ identifier: '0671234567', password: 'secret' }).success).toBe(true);
    expect(schema.safeParse({ identifier: '+380671234567', password: 'secret' }).success).toBe(true);

    expect(schema.safeParse({ identifier: 'invalid-id', password: 'secret' }).success).toBe(false);
    expect(schema.safeParse({ identifier: 'client@roomly.local', password: '' }).success).toBe(
      false,
    );
  });

  it('prevents open-redirect attacks and auth loops in sanitizeReturnTo', () => {
    expect(sanitizeReturnTo('/hotels/hotel-1?guests=2')).toBe('/hotels/hotel-1?guests=2');
    expect(sanitizeReturnTo('/client/bookings')).toBe('/client/bookings');

    expect(sanitizeReturnTo('https://evil.com/phish')).toBe('/hotels');
    expect(sanitizeReturnTo('http://evil.com')).toBe('/hotels');
    expect(sanitizeReturnTo('//evil.com/steal')).toBe('/hotels');
    expect(sanitizeReturnTo('javascript:alert(1)')).toBe('/hotels');
    expect(sanitizeReturnTo('hotels/hotel-1')).toBe('/hotels');
    expect(sanitizeReturnTo('/login?returnTo=/admin')).toBe('/hotels');
    expect(sanitizeReturnTo('/register')).toBe('/hotels');
    expect(sanitizeReturnTo(null)).toBe('/hotels');
  });

  it('validates booking form dates, guest capacity, and overlap against room bookedPeriods', () => {
    const room: Room = {
      id: 'r-101',
      hotelId: 'h-1',
      roomNumber: '101',
      roomType: 'Standard',
      pricePerNight: 2000,
      capacity: 2,
      images: [],
      amenities: {
        airConditioning: true,
        tv: true,
        balcony: false,
        minibar: false,
        privateBathroom: true,
        workDesk: true,
        safe: false,
        hairdryer: true,
        coffeeMaker: false,
        soundproofing: false,
      },
      operationalStatus: 'active',
      bookedPeriods: [{ checkIn: '2026-12-15', checkOut: '2026-12-18' }],
    };

    const schema = createBookingFormSchema(room, '2026-12-10', 'uk');

    // Adjacent checkout/checkin is valid
    expect(
      schema.safeParse({ checkIn: '2026-12-18', checkOut: '2026-12-20', guests: 2 }).success,
    ).toBe(true);

    // Overlapping existing booking is rejected
    expect(
      schema.safeParse({ checkIn: '2026-12-17', checkOut: '2026-12-20', guests: 2 }).success,
    ).toBe(false);

    // Past checkIn and guests exceeding capacity are rejected
    expect(
      schema.safeParse({ checkIn: '2026-12-09', checkOut: '2026-12-11', guests: 3 }).success,
    ).toBe(false);
  });
});
