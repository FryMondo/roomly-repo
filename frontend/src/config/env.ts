import type { DataSourceMode } from '@/types';

function parseDataSource(raw: string | undefined): DataSourceMode {
  return raw?.trim().toLowerCase() === 'api' ? 'api' : 'mock';
}

function parseBoolean(raw: string | undefined, fallback: boolean): boolean {
  if (raw === undefined) return fallback;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  return fallback;
}

export const env = {
  dataSource: parseDataSource(import.meta.env.VITE_DATA_SOURCE),
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:3000').replace(/\/+$/, ''),
  appTimezone: import.meta.env.VITE_APP_TIMEZONE?.trim() || 'Europe/Kyiv',
  enableDevToolbar: parseBoolean(
    import.meta.env.VITE_ENABLE_DEV_TOOLBAR,
    import.meta.env.DEV,
  ),
} as const;
