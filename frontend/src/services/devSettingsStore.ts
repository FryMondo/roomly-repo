import { env } from '@/config/env';
import type { DevSettings } from '@/types';

const STORAGE_KEY = 'roomly_dev_settings_v1';

const DEFAULT_SETTINGS: DevSettings = {
  dataSource: env.dataSource,
  delayMs: 250,
  scenario: 'normal',
  demoRole: 'GUEST',
  theme: 'light',
};

function readInitialSettings(): DevSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<DevSettings>;
    return {
      dataSource: parsed.dataSource === 'api' || parsed.dataSource === 'mock' ? parsed.dataSource : DEFAULT_SETTINGS.dataSource,
      delayMs: typeof parsed.delayMs === 'number' && parsed.delayMs >= 0 ? parsed.delayMs : DEFAULT_SETTINGS.delayMs,
      scenario:
        parsed.scenario === 'normal' ||
        parsed.scenario === 'empty' ||
        parsed.scenario === 'error' ||
        parsed.scenario === 'conflict' ||
        parsed.scenario === 'unavailable'
          ? parsed.scenario
          : DEFAULT_SETTINGS.scenario,
      demoRole:
        parsed.demoRole === 'GUEST' ||
        parsed.demoRole === 'CLIENT' ||
        parsed.demoRole === 'HOTEL_STAFF' ||
        parsed.demoRole === 'ADMIN'
          ? parsed.demoRole
          : DEFAULT_SETTINGS.demoRole,
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : DEFAULT_SETTINGS.theme,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

let currentSettings: DevSettings = readInitialSettings();
const listeners = new Set<(settings: DevSettings) => void>();

export function getDevSettings(): DevSettings {
  return currentSettings;
}

export function updateDevSettings(patch: Partial<DevSettings>): DevSettings {
  currentSettings = { ...currentSettings, ...patch };
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(currentSettings));
    } catch {
      // Ignore storage quota errors
    }
  }
  for (const listener of listeners) {
    listener(currentSettings);
  }
  return currentSettings;
}

export function subscribeDevSettings(listener: (settings: DevSettings) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
