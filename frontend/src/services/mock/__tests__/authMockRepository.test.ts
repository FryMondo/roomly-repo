import { describe, expect, it } from 'vitest';
import { ApiError } from '@/api/apiError';
import { adminMockRepository } from '@/services/mock/adminMockRepository';
import { authMockRepository, switchMockDemoRole } from '@/services/mock/authMockRepository';
import { DEMO_ACCOUNTS } from '@/services/mock/mockUsersStore';

const CLIENT_DEMO = DEMO_ACCOUNTS.find((a) => a.role === 'CLIENT')!;
const MANAGER_DEMO = DEMO_ACCOUNTS.find((a) => a.role === 'HOTEL_STAFF')!;

describe('authMockRepository', () => {
  it('registers a new CLIENT user with normalized email/phone and opens a session', async () => {
    const session = await authMockRepository.signUp({
      fullName: '  Оксана Ткаченко  ',
      email: '  OKSANA.New@Roomly.UA ',
      phone: '067 999-88-77',
      password: 'Password123',
    });

    expect(session.user.role).toBe('CLIENT');
    expect(session.user.fullName).toBe('Оксана Ткаченко');
    expect(session.user.email).toBe('oksana.new@roomly.ua');
    expect(session.user.phone).toBe('+380679998877');
    expect(session.expiresIn).toBeGreaterThan(0);

    const me = await authMockRepository.getMe();
    expect(me?.id).toBe(session.user.id);
  });

  it('rejects duplicate email (409 EMAIL_TAKEN) and duplicate phone (409 PHONE_TAKEN)', async () => {
    await expect(
      authMockRepository.signUp({
        fullName: 'Дублікат Пошти',
        email: CLIENT_DEMO.email.toUpperCase(),
        phone: '099 111-22-33',
        password: 'Password123',
      }),
    ).rejects.toMatchObject({
      status: 409,
      code: 'EMAIL_TAKEN',
    });

    // Local 0... phone format collides with seeded +380671234567
    await expect(
      authMockRepository.signUp({
        fullName: 'Дублікат Телефону',
        email: 'unique.user@roomly.local',
        phone: '067 123-45-67',
        password: 'Password123',
      }),
    ).rejects.toMatchObject({
      status: 409,
      code: 'PHONE_TAKEN',
    });
  });

  it('signs in by both email and local Ukrainian phone number', async () => {
    const byEmail = await authMockRepository.signIn({
      identifier: `  ${CLIENT_DEMO.email.toUpperCase()} `,
      password: CLIENT_DEMO.password,
    });
    expect(byEmail.user.id).toBe(CLIENT_DEMO.id);

    await authMockRepository.logout();
    expect(await authMockRepository.getMe()).toBeNull();

    const byLocalPhone = await authMockRepository.signIn({
      identifier: '067 123-45-67',
      password: CLIENT_DEMO.password,
    });
    expect(byLocalPhone.user.id).toBe(CLIENT_DEMO.id);
    expect((await authMockRepository.getMe())?.id).toBe(CLIENT_DEMO.id);
  });

  it('rejects invalid password and unknown identifier with 401 INVALID_CREDENTIALS', async () => {
    await expect(
      authMockRepository.signIn({
        identifier: CLIENT_DEMO.email,
        password: 'WrongPassword1!',
      }),
    ).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof ApiError && err.status === 401 && err.code === 'INVALID_CREDENTIALS',
    );

    await expect(
      authMockRepository.signIn({
        identifier: 'nobody@roomly.local',
        password: CLIENT_DEMO.password,
      }),
    ).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_CREDENTIALS',
    });
  });

  it('rejects sign-in of a blocked user with 403 USER_BLOCKED', async () => {
    switchMockDemoRole('ADMIN');
    await adminMockRepository.toggleUserBlocked(CLIENT_DEMO.id, true);
    await authMockRepository.logout();

    await expect(
      authMockRepository.signIn({
        identifier: CLIENT_DEMO.email,
        password: CLIENT_DEMO.password,
      }),
    ).rejects.toMatchObject({
      status: 403,
      code: 'USER_BLOCKED',
    });
  });

  it('updates signed-in user profile and guards against email/phone conflicts', async () => {
    await authMockRepository.signIn({
      identifier: CLIENT_DEMO.email,
      password: CLIENT_DEMO.password,
    });

    const updated = await authMockRepository.updateProfile({
      fullName: 'Олена Коваленко-Оновлена',
      email: 'olena.updated@roomly.local',
      phone: '067 555-44-33',
      telegram: 'olena_kovalenko',
    });

    expect(updated.fullName).toBe('Олена Коваленко-Оновлена');
    expect(updated.email).toBe('olena.updated@roomly.local');
    expect(updated.phone).toBe('+380675554433');
    expect(updated.telegram).toBe('@olena_kovalenko');

    // Cannot take another user's email or phone
    await expect(
      authMockRepository.updateProfile({
        fullName: updated.fullName ?? 'Олена',
        email: MANAGER_DEMO.email,
        phone: updated.phone ?? '+380675554433',
      }),
    ).rejects.toMatchObject({ status: 409, code: 'EMAIL_TAKEN' });

    await expect(
      authMockRepository.updateProfile({
        fullName: updated.fullName ?? 'Олена',
        email: updated.email,
        phone: MANAGER_DEMO.phone,
      }),
    ).rejects.toMatchObject({ status: 409, code: 'PHONE_TAKEN' });
  });
});
