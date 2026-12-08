import { useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { getServices } from '@/services';
import type { ManagerGuestSummary } from '@/types';
import { formatPhoneDisplay } from '@/utils/phone';
import { formatDateUk } from '@/utils/stayDates';
import { useManagerCabinetContext } from '../useManagerCabinetContext';
import styles from '../ManagerPages.module.css';

export function ManagerGuestsPage() {
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();
  const { effectiveManagerId, buildPath } = useManagerCabinetContext();
  const captionId = useId();

  const [guests, setGuests] = useState<ManagerGuestSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isForbidden, setIsForbidden] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setIsForbidden(false);
    setErrorMessage(null);

    getServices()
      .manager.listManagerGuests(effectiveManagerId)
      .then((list) => {
        if (!cancelled) setGuests(list);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          if (isApiError(error) && error.status === 403) {
            setIsForbidden(true);
          } else {
            setErrorMessage(getUserErrorMessage(error));
          }
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    effectiveManagerId,
    user?.id,
    settings.dataSource,
    settings.delayMs,
    settings.scenario,
    reloadKey,
  ]);

  const filteredGuests = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    if (!needle) return guests;
    return guests.filter((item) =>
      [item.fullName, item.email, item.phone ?? '', item.telegram ?? '']
        .join(' ')
        .toLowerCase()
        .includes(needle),
    );
  }, [guests, searchQuery]);

  if (isLoading) return <LoadingState />;

  if (isForbidden) {
    return (
      <EmptyState
        title={t.cabinets.manager.errors.forbiddenTitle}
        description={t.cabinets.manager.errors.forbiddenDescription}
      />
    );
  }

  if (errorMessage) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  const mg = t.cabinets.manager.guests;

  return (
    <div className={styles.panel}>
      <div>
        <h1 className={styles.title}>{t.cabinets.manager.pages.guests}</h1>
        <p className={styles.subtitle}>{mg.subtitle}</p>
      </div>

      {guests.length > 0 ? (
        <search className={styles.filterBar}>
          <label className={styles.filterField}>
            <span>{mg.searchLabel}</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={mg.searchPlaceholder}
              className={styles.input}
            />
          </label>
        </search>
      ) : null}

      {guests.length === 0 ? (
        <EmptyState title={mg.emptyTitle} description={mg.emptyDescription} />
      ) : filteredGuests.length === 0 ? (
        <EmptyState title={mg.emptyFilteredTitle} description={mg.emptyFilteredDescription} />
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={captionId}
          className={styles.tableWrapper}
        >
          <table className={styles.table}>
            <caption id={captionId} className={styles.tableCaption}>
              {mg.tableCaption}
            </caption>
            <thead>
              <tr>
                <th scope="col">{mg.columns.guest}</th>
                <th scope="col">{mg.columns.contacts}</th>
                <th scope="col">{mg.columns.hotels}</th>
                <th scope="col">{mg.columns.bookingsCount}</th>
                <th scope="col">{mg.columns.lastCheckIn}</th>
                <th scope="col">{mg.columns.actions}</th>
              </tr>
            </thead>
            <tbody>
              {filteredGuests.map((guest) => (
                <tr key={guest.userId}>
                  <th scope="row">{guest.fullName}</th>
                  <td data-label={mg.columns.contacts}>
                    <div className={styles.cellStack}>
                      <span>{guest.email}</span>
                      <span className={styles.cellSub}>
                        {guest.phone ? formatPhoneDisplay(guest.phone) : mg.notProvided}
                        {guest.telegram ? ` · ${guest.telegram}` : ''}
                      </span>
                    </div>
                  </td>
                  <td data-label={mg.columns.hotels}>{guest.hotelNames.join(', ')}</td>
                  <td data-label={mg.columns.bookingsCount}>
                    <div className={styles.cellStack}>
                      <span>{guest.bookingsCount}</span>
                      <span className={styles.cellSub}>
                        {interpolate(mg.activeBookingsCount, {
                          count: guest.activeBookingsCount,
                        })}
                      </span>
                    </div>
                  </td>
                  <td data-label={mg.columns.lastCheckIn}>{formatDateUk(guest.lastCheckIn)}</td>
                  <td data-label={mg.columns.actions}>
                    <Link
                      to={buildPath(`bookings?guest=${encodeURIComponent(guest.userId)}`)}
                      className={styles.secondaryLink}
                    >
                      {mg.viewBookings}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
