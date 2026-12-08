import type { DemoActorRole } from './role';

export type DataSourceMode = 'mock' | 'api';

export type MockScenario = 'normal' | 'empty' | 'error' | 'conflict' | 'unavailable';

export type ThemeMode = 'light' | 'dark';

export interface DevSettings {
  dataSource: DataSourceMode;
  delayMs: number;
  scenario: MockScenario;
  demoRole: DemoActorRole;
  theme: ThemeMode;
}
