import { beforeEach } from 'vitest';
import { updateDevSettings } from '@/services/devSettingsStore';
import { resetAllMockData } from '@/services/mock/resetMockData';

class MemoryStorage implements Storage {
  private readonly store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? (this.store.get(key) ?? null) : null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
}

const localStorageStub = new MemoryStorage();
const sessionStorageStub = new MemoryStorage();

const windowStub = {
  localStorage: localStorageStub,
  sessionStorage: sessionStorageStub,
  setTimeout: globalThis.setTimeout.bind(globalThis),
  clearTimeout: globalThis.clearTimeout.bind(globalThis),
};

Object.defineProperty(globalThis, 'localStorage', {
  value: localStorageStub,
  configurable: true,
  writable: true,
});

Object.defineProperty(globalThis, 'sessionStorage', {
  value: sessionStorageStub,
  configurable: true,
  writable: true,
});

Object.defineProperty(globalThis, 'window', {
  value: windowStub,
  configurable: true,
  writable: true,
});

beforeEach(() => {
  localStorageStub.clear();
  sessionStorageStub.clear();
  resetAllMockData();
  updateDevSettings({
    dataSource: 'mock',
    delayMs: 0,
    scenario: 'normal',
  });
});
