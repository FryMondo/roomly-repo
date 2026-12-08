import { ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { env } from '@/config/env';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { resetAllMockData } from '@/services';
import type { DataSourceMode, DemoActorRole, MockScenario } from '@/types';
import styles from './DevToolbar.module.css';

const DELAY_OPTIONS = [0, 250, 800, 2000] as const;

export function DevToolbar() {
  const { settings, updateSettings } = useDevSettings();
  const { user, isAuthenticated, role, switchDemoRole } = useAuth();
  const { t } = useLocale();
  const [isOpen, setIsOpen] = useState(false);

  const isProdApi = import.meta.env.PROD && settings.dataSource === 'api';
  const canShow = !env.devToolbarDisabled && (!isProdApi || (isAuthenticated && role === 'ADMIN'));

  if (!canShow) {
    return null;
  }

  const isApiMode = settings.dataSource === 'api';
  const activeRoleLabel = role ?? 'GUEST';

  return (
    <aside className={styles.wrapper} aria-label={t.common.devToolbar.title}>
      {!isOpen ? (
        <button
          type="button"
          className={styles.togglePill}
          onClick={() => setIsOpen(true)}
        >
          <SlidersHorizontal size={15} aria-hidden="true" />
          <span>{t.common.devToolbar.title}</span>
          <span className={styles.pillMeta}>
            {settings.dataSource.toUpperCase()} · {activeRoleLabel}
          </span>
          <ChevronUp size={15} aria-hidden="true" />
        </button>
      ) : (
        <div className={styles.panel}>
          <header className={styles.panelHeader}>
            <div className={styles.panelTitleRow}>
              <SlidersHorizontal size={16} aria-hidden="true" />
              <strong>{t.common.devToolbar.expand}</strong>
            </div>
            <button
              type="button"
              className={styles.collapseButton}
              onClick={() => setIsOpen(false)}
              aria-label={t.common.devToolbar.collapse}
            >
              <ChevronDown size={16} aria-hidden="true" />
            </button>
          </header>

          <div className={styles.grid}>
            <label className={styles.field}>
              <span>{t.common.devToolbar.dataSource}</span>
              <select
                value={settings.dataSource}
                onChange={(event) =>
                  updateSettings({ dataSource: event.target.value as DataSourceMode })
                }
                disabled={isProdApi}
              >
                <option value="mock">{t.common.devToolbar.sourceMock}</option>
                <option value="api">{t.common.devToolbar.sourceApi}</option>
              </select>
            </label>

            {!isApiMode ? (
              <label className={styles.field}>
                <span>{t.common.devToolbar.role}</span>
                <select
                  value={role ?? 'GUEST'}
                  onChange={(event) =>
                    void switchDemoRole(event.target.value as DemoActorRole)
                  }
                >
                  <option value="GUEST">{t.common.roles.GUEST}</option>
                  <option value="CLIENT">{t.common.roles.CLIENT}</option>
                  <option value="HOTEL_STAFF">{t.common.roles.HOTEL_STAFF}</option>
                  <option value="ADMIN">{t.common.roles.ADMIN}</option>
                </select>
                <span className={styles.accountHint}>
                  {interpolate(t.common.devToolbar.currentAccount, {
                    account: user?.email ?? t.common.roles.GUEST,
                  })}
                </span>
              </label>
            ) : (
              <div className={styles.field}>
                <span>{t.common.devToolbar.authenticatedRole}</span>
                <div className={styles.readOnlyValue}>
                  {role ? t.common.roles[role] : t.common.roles.GUEST}
                </div>
              </div>
            )}

            {!isProdApi ? (
              <>
                <label className={styles.field}>
                  <span>{t.common.devToolbar.delay}</span>
                  <select
                    value={settings.delayMs}
                    onChange={(event) =>
                      updateSettings({ delayMs: Number(event.target.value) })
                    }
                    disabled={isApiMode}
                  >
                    {DELAY_OPTIONS.map((ms) => (
                      <option key={ms} value={ms}>
                        {ms} ms
                      </option>
                    ))}
                  </select>
                </label>

                <label className={styles.field}>
                  <span>{t.common.devToolbar.scenario}</span>
                  <select
                    value={settings.scenario}
                    onChange={(event) =>
                      updateSettings({ scenario: event.target.value as MockScenario })
                    }
                    disabled={isApiMode}
                  >
                    <option value="normal">{t.common.devToolbar.scenarios.normal}</option>
                    <option value="empty">{t.common.devToolbar.scenarios.empty}</option>
                    <option value="error">{t.common.devToolbar.scenarios.error}</option>
                    <option value="conflict">{t.common.devToolbar.scenarios.conflict}</option>
                    <option value="unavailable">{t.common.devToolbar.scenarios.unavailable}</option>
                  </select>
                </label>

                <div className={styles.actionsRow}>
                  <button
                    type="button"
                    className={styles.resetButton}
                    title={t.common.devToolbar.resetAllHint}
                    onClick={() => {
                      resetAllMockData();
                      window.location.reload();
                    }}
                    disabled={isApiMode}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    <span>{t.common.devToolbar.resetAllData}</span>
                  </button>
                </div>
              </>
            ) : null}
          </div>

          {isApiMode ? (
            <p className={styles.apiNote}>
              {isProdApi ? `${t.common.devToolbar.prodAdminNotice} ` : ''}
              {interpolate(t.common.devToolbar.apiNotice, { baseUrl: env.apiBaseUrl })}
            </p>
          ) : null}

          <div className={styles.quickLinks}>
            <span className={styles.quickLinksLabel}>{t.common.devToolbar.quickRoutes}:</span>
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
