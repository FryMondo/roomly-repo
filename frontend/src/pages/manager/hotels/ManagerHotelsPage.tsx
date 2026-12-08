import { Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { FallbackImage } from '@/components/media/FallbackImage';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { getServices } from '@/services';
import type { HotelModerationStatus, ManagerHotelItem } from '@/types';
import { ModerationStatusBadge } from '../components/ModerationStatusBadge';
import { useManagerCabinetContext } from '../useManagerCabinetContext';
import styles from '../ManagerPages.module.css';

type StatusFilter = 'all' | HotelModerationStatus;

export function ManagerHotelsPage() {
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();
  const { effectiveManagerId, buildPath } = useManagerCabinetContext();

  const [hotels, setHotels] = useState<ManagerHotelItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isForbidden, setIsForbidden] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setErrorMessage(null);
    setIsForbidden(false);

    getServices()
      .manager.listManagerHotels(effectiveManagerId)
      .then((list) => {
        if (!cancelled) setHotels(list);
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

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return hotels;
    return hotels.filter(
      (item) => (item.hotel.moderationStatus ?? 'approved') === statusFilter,
    );
  }, [hotels, statusFilter]);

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

  const mh = t.cabinets.manager.hotels;

  return (
    <div className={styles.panel}>
      <div className={styles.headerRow}>
        <div>
          <h1 className={styles.title}>{t.cabinets.manager.pages.hotels}</h1>
          <p className={styles.subtitle}>{mh.subtitle}</p>
        </div>
        <Link to={buildPath('hotels/new')} className={styles.primaryLink}>
          <Plus size={15} aria-hidden="true" />
          <span>{mh.actions.create}</span>
        </Link>
      </div>

      {hotels.length > 0 ? (
        <search className={styles.filterBar}>
          <label className={styles.filterField}>
            <span>{mh.filterLabel}</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              className={styles.select}
            >
              <option value="all">{mh.filterAll}</option>
              <option value="approved">{t.cabinets.manager.moderationStatuses.approved}</option>
              <option value="pending_moderation">
                {t.cabinets.manager.moderationStatuses.pending_moderation}
              </option>
              <option value="rejected">{t.cabinets.manager.moderationStatuses.rejected}</option>
            </select>
          </label>
        </search>
      ) : null}

      {hotels.length === 0 ? (
        <EmptyState
          title={mh.emptyTitle}
          description={mh.emptyDescription}
          action={
            <Link to={buildPath('hotels/new')} className={styles.primaryLink}>
              {mh.actions.create}
            </Link>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={mh.emptyFilteredTitle}
          description={mh.emptyFilteredDescription}
        />
      ) : (
        <div className={styles.list}>
          {filtered.map((item) => {
            const { hotel, roomsCount, activeRoomsCount, maintenanceRoomsCount, pendingModerationRequest } =
              item;
            const coverUrl = hotel.coverImageUrl ?? hotel.images[0]?.url;
            const isApproved = (hotel.moderationStatus ?? 'approved') === 'approved';

            return (
              <article key={hotel.id} className={styles.hotelCard}>
                <div className={styles.hotelThumbWrap}>
                  <FallbackImage
                    src={coverUrl}
                    alt={hotel.name}
                    fallbackTitle={hotel.name}
                    fallbackSubtitle={hotel.city}
                    className={styles.hotelThumb}
                  />
                </div>

                <div className={styles.hotelCardBody}>
                  <div>
                    <div className={styles.cardTitleRow}>
                      <h2 className={styles.cardTitle}>{hotel.name}</h2>
                      <ModerationStatusBadge status={hotel.moderationStatus} />
                      {pendingModerationRequest?.type === 'hotel_update' ? (
                        <Badge tone="info">{mh.pendingUpdateBadge}</Badge>
                      ) : null}
                    </div>
                    <p className={styles.cardMeta}>{hotel.address}</p>
                    <p className={styles.cardMeta}>
                      {interpolate(mh.roomsSummary, {
                        total: roomsCount,
                        active: activeRoomsCount,
                        maintenance: maintenanceRoomsCount,
                      })}
                    </p>
                  </div>

                  <div className={styles.cardActions}>
                    <Link
                      to={buildPath(`hotels/${hotel.id}`)}
                      className={styles.secondaryLink}
                    >
                      {mh.actions.details}
                    </Link>
                    <Link
                      to={buildPath(`hotels/${hotel.id}/rooms`)}
                      className={styles.secondaryLink}
                    >
                      {mh.actions.rooms}
                    </Link>
                    <Link
                      to={buildPath(`hotels/${hotel.id}/edit`)}
                      className={styles.secondaryLink}
                    >
                      {mh.actions.edit}
                    </Link>
                    {isApproved ? (
                      <Link to={`/hotels/${hotel.id}`} className={styles.secondaryLink}>
                        {mh.actions.viewPublic}
                      </Link>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
