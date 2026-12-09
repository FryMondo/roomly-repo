import { ExternalLink, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getUserErrorMessage } from '@/api/apiError';
import { getAdminManagerCabinetPath } from '@/app/routes';
import { FallbackImage } from '@/components/media/FallbackImage';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { ModerationStatusBadge } from '@/pages/manager/components/ModerationStatusBadge';
import { getServices } from '@/services';
import type { AdminHotelItem, HotelModerationStatus } from '@/types';
import styles from '../AdminPages.module.css';

type StatusFilter = 'all' | HotelModerationStatus;

function parseStatusParam(raw: string | null): StatusFilter {
  if (raw === 'approved' || raw === 'pending_moderation' || raw === 'rejected') {
    return raw;
  }
  return 'all';
}

export function AdminHotelsPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();

  const [hotels, setHotels] = useState<AdminHotelItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() =>
    parseStatusParam(searchParams.get('status')),
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setErrorMessage(null);

    getServices()
      .admin.listAllHotels()
      .then((list) => {
        if (!cancelled) setHotels(list);
      })
      .catch((error: unknown) => {
        if (!cancelled) setErrorMessage(getUserErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id, settings.dataSource, settings.delayMs, settings.scenario, reloadKey]);

  const filteredHotels = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return hotels.filter((item) => {
      const modStatus = item.hotel.moderationStatus ?? 'approved';
      if (statusFilter !== 'all' && modStatus !== statusFilter) return false;
      if (needle) {
        const haystack = [
          item.hotel.name,
          item.hotel.city,
          item.hotel.address,
          item.manager?.fullName ?? '',
          item.manager?.email ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [hotels, statusFilter, searchQuery]);

  if (isLoading) return <LoadingState />;

  if (errorMessage) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  const ah = t.cabinets.admin.hotels;

  return (
    <div className={styles.panel}>
      <div className={styles.headerRow}>
        <div>
          <h1 className={styles.title}>{t.cabinets.admin.pages.hotels}</h1>
          <p className={styles.subtitle}>{ah.subtitle}</p>
        </div>
      </div>

      {hotels.length > 0 ? (
        <search className={styles.filterBar}>
          <label className={styles.filterField}>
            <span>{ah.filters.statusLabel}</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              className={styles.select}
            >
              <option value="all">{ah.filters.allStatuses}</option>
              <option value="approved">{t.cabinets.manager.moderationStatuses.approved}</option>
              <option value="pending_moderation">
                {t.cabinets.manager.moderationStatuses.pending_moderation}
              </option>
              <option value="rejected">{t.cabinets.manager.moderationStatuses.rejected}</option>
            </select>
          </label>

          <label className={styles.filterField}>
            <span>{ah.filters.searchLabel}</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={ah.filters.searchPlaceholder}
              className={styles.input}
            />
          </label>
        </search>
      ) : null}

      {hotels.length === 0 ? (
        <EmptyState title={ah.emptyTitle} description={ah.emptyDescription} />
      ) : filteredHotels.length === 0 ? (
        <EmptyState title={ah.emptyFilteredTitle} description={ah.emptyFilteredDescription} />
      ) : (
        <div className={styles.list}>
          {filteredHotels.map((item) => {
            const {
              hotel,
              manager,
              roomsCount,
              activeRoomsCount,
              maintenanceRoomsCount,
              bookingsCount,
              pendingModerationRequest,
            } = item;
            const isApproved = (hotel.moderationStatus ?? 'approved') === 'approved';
            const cover = hotel.coverImageUrl ?? hotel.images[0]?.url;

            return (
              <article key={hotel.id} className={styles.hotelCard}>
                <div className={styles.hotelThumbWrap}>
                  <FallbackImage
                    src={cover}
                    alt={hotel.name}
                    fallbackTitle={hotel.name}
                    className={styles.hotelThumb}
                  />
                </div>

                <div className={styles.hotelCardBody}>
                  <div>
                    <div className={styles.cardTitleRow}>
                      <h2 className={styles.cardTitle}>{hotel.name}</h2>
                      <ModerationStatusBadge status={hotel.moderationStatus} />
                      {pendingModerationRequest?.type === 'hotel_update' ? (
                        <Badge tone="info">{ah.pendingUpdateBadge}</Badge>
                      ) : null}
                    </div>
                    <p className={styles.cardMeta}>{hotel.address}</p>
                    <p className={styles.cardMeta}>
                      {ah.managerLabel}{' '}
                      <strong>
                        {manager ? `${manager.fullName} (${manager.email})` : ah.unassignedManager}
                      </strong>
                    </p>
                    <p className={styles.cardMeta}>
                      {interpolate(ah.roomsSummary, {
                        total: roomsCount,
                        active: activeRoomsCount,
                        maintenance: maintenanceRoomsCount,
                        bookings: bookingsCount,
                      })}
                    </p>
                  </div>

                  <div className={styles.cardActions}>
                    <Link to={`/admin/hotels/${hotel.id}`} className={styles.primaryLink}>
                      {ah.actions.details}
                    </Link>
                    {manager ? (
                      <Link
                        to={getAdminManagerCabinetPath(manager.id, `hotels/${hotel.id}`)}
                        className={styles.secondaryLink}
                      >
                        <ShieldCheck size={14} aria-hidden="true" />
                        <span>{ah.actions.openCabinet}</span>
                      </Link>
                    ) : null}
                    {isApproved ? (
                      <Link to={`/hotels/${hotel.id}`} className={styles.secondaryLink}>
                        <ExternalLink size={14} aria-hidden="true" />
                        <span>{ah.actions.viewPublic}</span>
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
