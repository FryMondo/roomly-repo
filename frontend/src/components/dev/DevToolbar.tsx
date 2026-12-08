import { ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { env } from '@/config/env';
import { useDevSettings } from '@/context/DevSettingsContext';
import { interpolate, uk } from '@/i18n';
import { sessionBookingsStore } from '@/services';
import type { DataSourceMode, DemoActorRole, MockScenario, ThemeMode } from '@/types';
import styles from './DevToolbar.module.css';

const DELAY_OPTIONS = [0, 250, 800, 2000] as const;

export function DevToolbar() {
  const { settings, updateSettings } = useDevSettings();
  const [isOpen, setIsOpen] = useState(false);

  if (!env.enableDevToolbar) {
    return null;
  }

  return (
    <aside className={styles.wrapper} aria-label={uk.common.devToolbar.title}>
      {!isOpen ? (
        <button
          type="button"
          className={styles.togglePill}
          onClick={() => setIsOpen(true)}
        >
          <SlidersHorizontal size={15} aria-hidden="true" />
          <span>{uk.common.devToolbar.title}</span>
          <span className={styles.pillMeta}>
            {settings.dataSource.toUpperCase()} · {settings.demoRole}
          </span>
          <ChevronUp size={15} aria-hidden="true" />
        </button>
      ) : (
        <div className={styles.panel}>
          <header className={styles.panelHeader}>
            <div className={styles.panelTitleRow}>
              <SlidersHorizontal size={16} aria-hidden="true" />
              <strong>{uk.common.devToolbar.expand}</strong>
            </div>
            <button
              type="button"
              className={styles.collapseButton}
              onClick={() => setIsOpen(false)}
              aria-label={uk.common.devToolbar.collapse}
            >
              <ChevronDown size={16} aria-hidden="true" />
            </button>
          </header>

          <div className={styles.grid}>
            <label className={styles.field}>
              <span>{uk.common.devToolbar.dataSource}</span>
              <select
                value={settings.dataSource}
                onChange={(event) =>
                  updateSettings({ dataSource: event.target.value as DataSourceMode })
                }
              >
                <option value="mock">{uk.common.devToolbar.sourceMock}</option>
                <option value="api">{uk.common.devToolbar.sourceApi}</option>
              </select>
            </label>

            <label className={styles.field}>
              <span>{uk.common.devToolbar.delay}</span>
              <select
                value={settings.delayMs}
                onChange={(event) =>
                  updateSettings({ delayMs: Number(event.target.value) })
                }
                disabled={settings.dataSource === 'api'}
              >
                {DELAY_OPTIONS.map((ms) => (
                  <option key={ms} value={ms}>
                    {ms} ms
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.field}>
              <span>{uk.common.devToolbar.scenario}</span>
              <select
                value={settings.scenario}
                onChange={(event) =>
                  updateSettings({ scenario: event.target.value as MockScenario })
                }
                disabled={settings.dataSource === 'api'}
              >
                <option value="normal">{uk.common.devToolbar.scenarios.normal}</option>
                <option value="empty">{uk.common.devToolbar.scenarios.empty}</option>
                <option value="error">{uk.common.devToolbar.scenarios.error}</option>
                <option value="conflict">{uk.common.devToolbar.scenarios.conflict}</option>
                <option value="unavailable">{uk.common.devToolbar.scenarios.unavailable}</option>
              </select>
            </label>

            <label className={styles.field}>
              <span>{uk.common.devToolbar.role}</span>
              <select
                value={settings.demoRole}
                onChange={(event) =>
                  updateSettings({ demoRole: event.target.value as DemoActorRole })
                }
                disabled={settings.dataSource === 'api'}
              >
                <option value="GUEST">{uk.common.roles.GUEST}</option>
                <option value="CLIENT">{uk.common.roles.CLIENT}</option>
                <option value="HOTEL_STAFF">{uk.common.roles.HOTEL_STAFF}</option>
                <option value="ADMIN">{uk.common.roles.ADMIN}</option>
              </select>
            </label>

            <label className={styles.field}>
              <span>{uk.common.devToolbar.theme}</span>
              <select
                value={settings.theme}
                onChange={(event) =>
                  updateSettings({ theme: event.target.value as ThemeMode })
                }
              >
                <option value="light">{uk.common.devToolbar.themeLight}</option>
                <option value="dark">{uk.common.devToolbar.themeDark}</option>
              </select>
            </label>

            <div className={styles.actionsRow}>
              <button
                type="button"
                className={styles.resetButton}
                onClick={() => {
                  sessionBookingsStore.clear();
                  window.location.reload();
                }}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>{uk.common.devToolbar.resetBookings}</span>
              </button>
            </div>
          </div>

          {settings.dataSource === 'api' ? (
            <p className={styles.apiNote}>
              {interpolate(uk.common.devToolbar.apiNotice, { baseUrl: env.apiBaseUrl })}
            </p>
          ) : null}

          <div className={styles.quickLinks}>
            <span className={styles.quickLinksLabel}>{uk.common.devToolbar.quickRoutes}:</span>
            <Link to="/hotels">/hotels</Link>
            <Link to="/client/bookings">/client</Link>
            <Link to="/manager/dashboard">/manager</Link>
            <Link to="/admin/dashboard">/admin</Link>
            <Link to="/403">/403</Link>
            <Link to="/503">/503</Link>
          </div>
        </div>
      )}
    </aside>
  );
}
