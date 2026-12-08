import type { User, UserRole } from '@/types';
import { normalizeEmail, normalizePhone } from '@/utils/phone';
import { readJson, removeKey, writeJson } from './storage';

export const MOCK_USERS_STORAGE_KEY = 'roomly_mock_users_v1';
export const MOCK_SESSION_STORAGE_KEY = 'roomly_mock_session_v1';

/**
 * Mock-only user record stored in localStorage.
 * Plaintext password is only for local mock auth simulation and is never used in API mode.
 */
export interface MockUserRecord extends User {
  password: string;
}

export interface MockSession {
  userId: string;
  source: 'form' | 'devToolbar';
  createdAt: string;
}

export interface DemoAccountInfo {
  readonly id: string;
  readonly role: UserRole;
  readonly email: string;
  readonly phone: string;
  readonly password: string;
  readonly fullName: string;
}

const SEED_TIMESTAMP = '2026-10-01T10:00:00.000Z';

export const DEMO_ACCOUNTS: readonly DemoAccountInfo[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    role: 'CLIENT',
    email: 'client@roomly.local',
    phone: '+380671234567',
    password: 'Client123!',
    fullName: 'Олена Коваленко',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    role: 'HOTEL_STAFF',
    email: 'manager@roomly.local',
    phone: '+380507654321',
    password: 'Manager123!',
    fullName: 'Тарас Мельник',
  },
  {
    id: '44444444-4444-4444-8444-444444444444',
    role: 'HOTEL_STAFF',
    email: 'nataliia.bondar@roomly.local',
    phone: '+380674128890',
    password: 'Manager123!',
    fullName: 'Наталія Бондар',
  },
  {
    id: '55555555-5555-4555-8555-555555555555',
    role: 'HOTEL_STAFF',
    email: 'oleksii.hnatiuk@roomly.local',
    phone: '+380932051477',
    password: 'Manager123!',
    fullName: 'Олексій Гнатюк',
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    role: 'ADMIN',
    email: 'admin@roomly.local',
    phone: '+380639990011',
    password: 'Admin123!',
    fullName: 'Ірина Савченко',
  },
] as const;

const EXTRA_SEED_CLIENTS: readonly (DemoAccountInfo & { telegram?: string })[] = [
  {
    id: '66666666-6666-4666-8666-666666666666',
    role: 'CLIENT',
    email: 'dmytro.petrenko@roomly.local',
    phone: '+380663334455',
    password: 'Client123!',
    fullName: 'Дмитро Петренко',
    telegram: '@dmytro_petrenko',
  },
  {
    id: '77777777-7777-4777-8777-777777777777',
    role: 'CLIENT',
    email: 'mariia.lysenko@roomly.local',
    phone: '+380975556677',
    password: 'Client123!',
    fullName: 'Марія Лисенко',
  },
] as const;

function buildSeedRecords(): MockUserRecord[] {
  const demoRecords = DEMO_ACCOUNTS.map((account) => ({
    id: account.id,
    role: account.role,
    email: account.email,
    phone: account.phone,
    fullName: account.fullName,
    password: account.password,
    isBlocked: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  }));

  const extraClientRecords = EXTRA_SEED_CLIENTS.map((account) => ({
    id: account.id,
    role: account.role,
    email: account.email,
    phone: account.phone,
    fullName: account.fullName,
    telegram: account.telegram,
    password: account.password,
    isBlocked: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  }));

  return [...demoRecords, ...extraClientRecords];
}

function readUsers(): MockUserRecord[] {
  const raw = readJson<unknown>(MOCK_USERS_STORAGE_KEY, null);
  const seeds = buildSeedRecords();

  if (!Array.isArray(raw)) {
    writeJson(MOCK_USERS_STORAGE_KEY, seeds);
    return seeds;
  }

  const records = raw.filter(
    (item): item is MockUserRecord =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as MockUserRecord).id === 'string' &&
      typeof (item as MockUserRecord).email === 'string',
  );

  let changed = records.length !== raw.length;
  for (const seed of seeds) {
    if (!records.some((item) => item.id === seed.id)) {
      records.push(seed);
      changed = true;
    }
  }

  if (changed) {
    writeJson(MOCK_USERS_STORAGE_KEY, records);
  }

  return records;
}

function writeUsers(records: MockUserRecord[]): void {
  writeJson(MOCK_USERS_STORAGE_KEY, records);
}

export function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const value = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

export function toPublicUser(record: MockUserRecord): User {
  const { password: _password, ...publicUser } = record;
  return publicUser;
}

export function listUsers(): MockUserRecord[] {
  return readUsers();
}

export function findById(id: string): MockUserRecord | undefined {
  return readUsers().find((user) => user.id === id);
}

export function findByEmail(email: string): MockUserRecord | undefined {
  const normalized = normalizeEmail(email);
  return readUsers().find((user) => normalizeEmail(user.email) === normalized);
}

export function findByPhone(phone: string): MockUserRecord | undefined {
  const normalized = normalizePhone(phone);
  if (!normalized) return undefined;
  return readUsers().find((user) => Boolean(user.phone) && normalizePhone(user.phone ?? '') === normalized);
}

export function findByIdentifier(identifier: string): MockUserRecord | undefined {
  const trimmed = identifier.trim();
  if (trimmed.includes('@')) {
    return findByEmail(trimmed);
  }
  return findByPhone(trimmed);
}

export function insertUser(record: MockUserRecord): MockUserRecord {
  const users = readUsers();
  users.push(record);
  writeUsers(users);
  return record;
}

export function updateUser(
  id: string,
  patch: Partial<Omit<MockUserRecord, 'id' | 'createdAt'>>,
): MockUserRecord | undefined {
  const users = readUsers();
  const index = users.findIndex((user) => user.id === id);
  if (index === -1) return undefined;
  const updated: MockUserRecord = {
    ...users[index],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  users[index] = updated;
  writeUsers(users);
  return updated;
}

export function getSession(): MockSession | null {
  const raw = readJson<unknown>(MOCK_SESSION_STORAGE_KEY, null);
  if (
    !raw ||
    typeof raw !== 'object' ||
    typeof (raw as MockSession).userId !== 'string'
  ) {
    return null;
  }
  return raw as MockSession;
}

export function setSession(session: MockSession): void {
  writeJson(MOCK_SESSION_STORAGE_KEY, session);
}

export function clearSession(): void {
  removeKey(MOCK_SESSION_STORAGE_KEY);
}

export function getSessionUser(): User | null {
  const session = getSession();
  if (!session) return null;
  const record = findById(session.userId);
  if (!record || record.isBlocked) {
    clearSession();
    return null;
  }
  return toPublicUser(record);
}

export function getDemoAccountByRole(role: UserRole): DemoAccountInfo {
  const found = DEMO_ACCOUNTS.find((account) => account.role === role);
  return found ?? DEMO_ACCOUNTS[0];
}

export function resetUsersAndSession(): void {
  removeKey(MOCK_USERS_STORAGE_KEY);
  removeKey(MOCK_SESSION_STORAGE_KEY);
}
