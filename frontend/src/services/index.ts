import type { ServiceRegistry } from './contracts';
import { getDevSettings } from './devSettingsStore';
import { apiServices } from './api';
import { mockServices } from './mock';

export function getServices(): ServiceRegistry {
  const { dataSource } = getDevSettings();
  return dataSource === 'api' ? apiServices : mockServices;
}

export * from './contracts';
export * from './devSettingsStore';
export { sessionBookingsStore } from './mock/sessionBookingsStore';
