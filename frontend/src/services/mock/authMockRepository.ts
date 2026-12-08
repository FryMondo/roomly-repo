import type { AuthRepository } from '@/services/contracts';
import { getDevSettings, updateDevSettings } from '@/services/devSettingsStore';
import type { AuthSession, DemoActorRole, SignInInput, SignUpInput, User, UserRole } from '@/types';
import { applyMockRuntime } from './runtime';

const MOCK_PRESET_BY_ROLE: Record<
  UserRole,
  { id: string; email: string; fullName: string; phone: string }
> = {
  CLIENT: {
    id: '11111111-1111-4111-8111-111111111111',
    email: 'client@roomly.local',
    fullName: 'Олена Коваленко',
    phone: '+380 67 123 45 67',
  },
  HOTEL_STAFF: {
    id: '22222222-2222-4222-8222-222222222222',
    email: 'manager@roomly.local',
    fullName: 'Тарас Мельник',
    phone: '+380 50 765 43 21',
  },
  ADMIN: {
    id: '33333333-3333-4333-8333-333333333333',
    email: 'admin@roomly.local',
    fullName: 'Ірина Савченко',
    phone: '+380 63 999 00 11',
  },
};

export function getMockUserIdForRole(role: DemoActorRole): string {
  if (role === 'GUEST') {
    return 'demo-guest';
  }
  return MOCK_PRESET_BY_ROLE[role].id;
}

function buildDemoUser(role: UserRole, emailOverride?: string, fullNameOverride?: string): User {
  const now = '2026-10-01T10:00:00.000Z';
  const preset = MOCK_PRESET_BY_ROLE[role];
  return {
    id: preset.id,
    email: emailOverride || preset.email,
    role,
    fullName: fullNameOverride || preset.fullName,
    phone: preset.phone,
    createdAt: now,
    updatedAt: now,
  };
}

export const authMockRepository: AuthRepository = {
  async getMe(): Promise<User | null> {
    const { demoRole } = getDevSettings();
    if (demoRole === 'GUEST') {
      return null;
    }
    return buildDemoUser(demoRole);
  },

  async signIn(input: SignInInput): Promise<AuthSession> {
    await applyMockRuntime({ kind: 'write' });
    const nextRole: UserRole = input.email.toLowerCase().includes('admin')
      ? 'ADMIN'
      : input.email.toLowerCase().includes('manager')
        ? 'HOTEL_STAFF'
        : 'CLIENT';

    updateDevSettings({ demoRole: nextRole });
    return {
      user: buildDemoUser(nextRole, input.email),
      expiresIn: 900,
    };
  },

  async signUp(input: SignUpInput): Promise<AuthSession> {
    await applyMockRuntime({ kind: 'write' });
    updateDevSettings({ demoRole: 'CLIENT' });
    return {
      user: buildDemoUser('CLIENT', input.email, input.fullName),
      expiresIn: 900,
    };
  },

  async logout(): Promise<void> {
    await applyMockRuntime({ kind: 'write' });
    updateDevSettings({ demoRole: 'GUEST' });
  },
};
