import type { DataSourceMode } from '@/types';

function parseDataSource(raw: string | undefined): DataSourceMode {
  return raw?.trim().toLowerCase() === 'api' ? 'api' : 'mock';
}

function parseExplicitFalse(raw: string | undefined): boolean {
  if (raw === undefined) return false;
  const normalized = raw.trim().toLowerCase();
  return normalized === 'false' || normalized === '0';
}

export const env = {
  dataSource: parseDataSource(import.meta.env.VITE_DATA_SOURCE),
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:3000').replace(/\/+$/, ''),
  appTimezone: import.meta.env.VITE_APP_TIMEZONE?.trim() || 'Europe/Kyiv',
  devToolbarDisabled: parseExplicitFalse(import.meta.env.VITE_ENABLE_DEV_TOOLBAR),
} as const;
