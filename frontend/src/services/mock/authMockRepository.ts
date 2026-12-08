import { ApiError } from '@/api/apiError';
import { getDictionary } from '@/i18n';
import type { AuthRepository } from '@/services/contracts';
import type {
  AuthSession,
  DemoActorRole,
  SignInInput,
  SignUpInput,
  UpdateProfileInput,
  User,
} from '@/types';
import {
  isValidPhone,
  normalizeEmail,
  normalizePhone,
  normalizeTelegram,
  TELEGRAM_PATTERN,
} from '@/utils/phone';
import {
  clearSession,
  createUuid,
  findByEmail,
  findByIdentifier,
  findByPhone,
  getDemoAccountByRole,
  getSessionUser,
  insertUser,
  setSession,
  toPublicUser,
  updateUser,
} from './mockUsersStore';
import { applyMockRuntime } from './runtime';

export function switchMockDemoRole(role: DemoActorRole): User | null {
  if (role === 'GUEST') {
    clearSession();
    return null;
  }
  const account = getDemoAccountByRole(role);
  setSession({
    userId: account.id,
    source: 'devToolbar',
    createdAt: new Date().toISOString(),
  });
  return getSessionUser();
}

export const authMockRepository: AuthRepository = {
  async getMe(): Promise<User | null> {
    return getSessionUser();
  },

  async signIn(input: SignInInput): Promise<AuthSession> {
    await applyMockRuntime({ kind: 'write' });
    const dict = getDictionary();

    const record = findByIdentifier(input.identifier);
    if (!record || record.password !== input.password) {
      throw new ApiError({
        status: 401,
        code: 'INVALID_CREDENTIALS',
        userMessage: dict.cabinets.auth.errors.invalidCredentials,
      });
    }

    if (record.isBlocked) {
      throw new ApiError({
        status: 403,
        code: 'USER_BLOCKED',
        userMessage: dict.cabinets.auth.errors.blocked,
      });
    }

    setSession({
      userId: record.id,
      source: 'form',
      createdAt: new Date().toISOString(),
    });

    return {
      user: toPublicUser(record),
      expiresIn: 900,
    };
  },

  async signUp(input: SignUpInput): Promise<AuthSession> {
    await applyMockRuntime({ kind: 'write' });
    const dict = getDictionary();

    const fullName = input.fullName.trim();
    const email = normalizeEmail(input.email);
    const phone = normalizePhone(input.phone);

    if (
      fullName.length < 2 ||
      !email.includes('@') ||
      !isValidPhone(phone) ||
      input.password.length < 8
    ) {
      throw ApiError.fromStatus(400);
    }

    if (findByEmail(email)) {
      throw new ApiError({
        status: 409,
        code: 'EMAIL_TAKEN',
        userMessage: dict.cabinets.auth.errors.emailTaken,
        details: { field: 'email' },
      });
    }

    if (findByPhone(phone)) {
      throw new ApiError({
        status: 409,
        code: 'PHONE_TAKEN',
        userMessage: dict.cabinets.auth.errors.phoneTaken,
        details: { field: 'phone' },
      });
    }

    const now = new Date().toISOString();
    const record = insertUser({
      id: createUuid(),
      email,
      phone,
      fullName,
      role: 'CLIENT',
      isBlocked: false,
      password: input.password,
      createdAt: now,
      updatedAt: now,
    });

    setSession({
      userId: record.id,
      source: 'form',
      createdAt: now,
    });

    return {
      user: toPublicUser(record),
      expiresIn: 900,
    };
  },

  async logout(): Promise<void> {
    await applyMockRuntime({ kind: 'write' });
    clearSession();
  },

  async updateProfile(input: UpdateProfileInput): Promise<User> {
    await applyMockRuntime({ kind: 'write' });
    const dict = getDictionary();

    const current = getSessionUser();
    if (!current) {
      throw ApiError.fromStatus(401);
    }

    const fullName = input.fullName.trim();
    const email = normalizeEmail(input.email);
    const phone = normalizePhone(input.phone);
    const rawTelegram = input.telegram?.trim() ?? '';

    if (
      fullName.length < 2 ||
      !email.includes('@') ||
      !isValidPhone(phone) ||
      (rawTelegram !== '' && !TELEGRAM_PATTERN.test(rawTelegram))
    ) {
      throw ApiError.fromStatus(400);
    }

    const existingEmail = findByEmail(email);
    if (existingEmail && existingEmail.id !== current.id) {
      throw new ApiError({
        status: 409,
        code: 'EMAIL_TAKEN',
        userMessage: dict.cabinets.auth.errors.emailTaken,
        details: { field: 'email' },
      });
    }

    const existingPhone = findByPhone(phone);
    if (existingPhone && existingPhone.id !== current.id) {
      throw new ApiError({
        status: 409,
        code: 'PHONE_TAKEN',
        userMessage: dict.cabinets.auth.errors.phoneTaken,
        details: { field: 'phone' },
      });
    }

    const updated = updateUser(current.id, {
      fullName,
      email,
      phone,
      telegram: normalizeTelegram(rawTelegram),
    });

    if (!updated) {
      throw ApiError.fromStatus(404);
    }

    return toPublicUser(updated);
  },
};
