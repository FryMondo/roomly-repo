import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getUserErrorMessage } from '@/api/apiError';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { getServices } from '@/services';
import type {
  AdminModerationRequestItem,
  ModerationRequestStatus,
  ModerationRequestType,
} from '@/types';
import { formatDateUk } from '@/utils/stayDates';
import { ModerationRequestStatusBadge } from '../components/ModerationRequestStatusBadge';
import styles from '../AdminPages.module.css';

type StatusFilter = 'all' | ModerationRequestStatus;
type TypeFilter = 'all' | ModerationRequestType;

function parseStatusParam(raw: string | null): StatusFilter {
  if (raw === 'pending' || raw === 'approved' || raw === 'rejected') return raw;
  return 'all';
}

function parseTypeParam(raw: string | null): TypeFilter {
  if (raw === 'new_hotel' || raw === 'hotel_update') return raw;
  return 'all';
}

export function AdminModerationPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();

  const [requests, setRequests] = useState<AdminModerationRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() =>
    parseStatusParam(searchParams.get('status')),
  );
  const [typeFilter, setTypeFilter] = useState<TypeFilter>(() =>
    parseTypeParam(searchParams.get('type')),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setErrorMessage(null);

    getServices()
      .admin.listModerationRequests()
      .then((list) => {
        if (!cancelled) setRequests(list);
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

  const filteredRequests = useMemo(() => {
    return requests.filter(({ request }) => {
      if (statusFilter !== 'all' && request.status !== statusFilter) return false;
      if (typeFilter !== 'all' && request.type !== typeFilter) return false;
      return true;
    });
  }, [requests, statusFilter, typeFilter]);

  if (isLoading) return <LoadingState />;

  if (errorMessage) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  const am = t.cabinets.admin.moderation;

  return (
    <div className={styles.panel}>
      <div>
        <h1 className={styles.title}>{t.cabinets.admin.pages.moderation}</h1>
        <p className={styles.subtitle}>{am.subtitle}</p>
      </div>

      {requests.length > 0 ? (
        <search className={styles.filterBar}>
          <label className={styles.filterField}>
            <span>{am.filters.statusLabel}</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              className={styles.select}
            >
              <option value="all">{am.filters.allStatuses}</option>
              <option value="pending">{t.cabinets.admin.moderationRequestStatuses.pending}</option>
              <option value="approved">
                {t.cabinets.admin.moderationRequestStatuses.approved}
              </option>
              <option value="rejected">
                {t.cabinets.admin.moderationRequestStatuses.rejected}
              </option>
            </select>
          </label>

          <label className={styles.filterField}>
            <span>{am.filters.typeLabel}</span>
            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value as TypeFilter)}
              className={styles.select}
            >
              <option value="all">{am.filters.allTypes}</option>
              <option value="new_hotel">{t.cabinets.admin.moderationRequestTypes.new_hotel}</option>
              <option value="hotel_update">
                {t.cabinets.admin.moderationRequestTypes.hotel_update}
              </option>
            </select>
          </label>
        </search>
      ) : null}

      {requests.length === 0 ? (
        <EmptyState title={am.emptyTitle} description={am.emptyDescription} />
      ) : filteredRequests.length === 0 ? (
        <EmptyState title={am.emptyFilteredTitle} description={am.emptyFilteredDescription} />
      ) : (
        <div className={styles.list}>
          {filteredRequests.map(({ request, hotel, manager }) => (
            <article key={request.id} className={styles.rowCard}>
              <div className={styles.rowMeta}>
                <div className={styles.cardTitleRow}>
                  <h2 className={styles.cardTitle}>{request.hotelName}</h2>
                  <Badge tone={request.type === 'new_hotel' ? 'info' : 'brand'}>
                    {t.cabinets.admin.moderationRequestTypes[request.type]}
                  </Badge>
                  <ModerationRequestStatusBadge status={request.status} />
                </div>
                <p className={styles.cardMeta}>
                  {hotel ? `${hotel.address} · ` : ''}
                  {manager
                    ? interpolate(am.managerLabel, { name: manager.fullName })
                    : ''}
                </p>
                <p className={styles.cardMeta}>
                  {interpolate(am.submittedAt, {
                    date: formatDateUk(request.submittedAt.slice(0, 10)),
                  })}
                  {request.reviewedAt
                    ? ` · ${interpolate(am.reviewedAt, {
                        date: formatDateUk(request.reviewedAt.slice(0, 10)),
                      })}`
                    : ''}
                </p>
                {request.comment ? (
                  <p className={styles.cardMeta}>
                    {interpolate(am.commentSnippet, { comment: request.comment })}
                  </p>
                ) : null}
              </div>

              <div className={styles.rowActions}>
                <Link
                  to={`/admin/moderation/${request.id}`}
                  className={styles.primaryLink}
                >
                  {am.reviewButton}
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
