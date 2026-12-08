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
export { switchMockDemoRole } from './mock/authMockRepository';
export { DEMO_ACCOUNTS, MOCK_SESSION_STORAGE_KEY } from './mock/mockUsersStore';
export { resetAllMockData } from './mock/resetMockData';
