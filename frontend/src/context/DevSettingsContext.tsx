import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  getDevSettings,
  subscribeDevSettings,
  updateDevSettings,
} from '@/services/devSettingsStore';
import type { DevSettings } from '@/types';

interface DevSettingsContextValue {
  settings: DevSettings;
  updateSettings: (patch: Partial<DevSettings>) => void;
}

const DevSettingsContext = createContext<DevSettingsContextValue | null>(null);

export function DevSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<DevSettings>(() => getDevSettings());

  useEffect(() => {
    return subscribeDevSettings(setSettings);
  }, []);

  useEffect(() => {
    if (settings.theme === 'dark') {
      document.documentElement.dataset.theme = 'dark';
    } else {
      delete document.documentElement.dataset.theme;
    }
  }, [settings.theme]);

  return (
    <DevSettingsContext.Provider
      value={{
        settings,
        updateSettings: updateDevSettings,
      }}
    >
      {children}
    </DevSettingsContext.Provider>
  );
}

export function useDevSettings(): DevSettingsContextValue {
  const ctx = useContext(DevSettingsContext);
  if (!ctx) {
    throw new Error('useDevSettings must be used inside DevSettingsProvider');
  }
  return ctx;
}
