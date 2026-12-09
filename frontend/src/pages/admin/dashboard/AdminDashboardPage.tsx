import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  FileClock,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getUserErrorMessage } from '@/api/apiError';
import { getAdminManagerCabinetPath, ROUTES } from '@/app/routes';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { BookingStatusBadge } from '@/pages/manager/components/BookingStatusBadge';
import { getServices } from '@/services';
import type { AdminDashboardData } from '@/types';
import { formatNumber, formatRoomTitle } from '@/utils/formatters';
import { formatDateUk } from '@/utils/stayDates';
import { ModerationRequestStatusBadge } from '../components/ModerationRequestStatusBadge';
import styles from '../AdminPages.module.css';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { locale, t } = useLocale();

  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setErrorMessage(null);

    getServices()
      .admin.getAdminDashboard()
      .then((res) => {
        if (!cancelled) setData(res);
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

  if (isLoading) return <LoadingState />;

  if (errorMessage || !data) {
    return (
      <ErrorState
        message={errorMessage ?? t.errors.http.unknown}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  const { kpi, recentPendingModeration, recentBookings } = data;
  const da = t.cabinets.admin.dashboard;

  const kpiCards = [
    {
      label: da.kpi.hotelsTotal,
      value: kpi.hotelsTotal,
      breakdown: interpolate(da.kpi.hotelsBreakdown, {
        approved: formatNumber(kpi.hotelsApproved, locale),
        pending: formatNumber(kpi.hotelsPendingModeration, locale),
        rejected: formatNumber(kpi.hotelsRejected, locale),
      }),
      icon: Building2,
    },
    {
      label: da.kpi.moderationPending,
      value: kpi.moderationPending,
      breakdown: interpolate(da.kpi.moderationBreakdown, {
        total: formatNumber(kpi.moderationTotal, locale),
      }),
      icon: FileClock,
    },
    {
      label: da.kpi.usersTotal,
      value: kpi.usersTotal,
      breakdown: interpolate(da.kpi.usersBreakdown, {
        active: formatNumber(kpi.usersActive, locale),
        blocked: formatNumber(kpi.usersBlocked, locale),
      }),
      icon: Users,
    },
    {
      label: da.kpi.managersTotal,
      value: kpi.managersTotal,
      breakdown: interpolate(da.kpi.managersBreakdown, {
        active: formatNumber(kpi.managersActive, locale),
      }),
      icon: ShieldAlert,
    },
    {
      label: da.kpi.bookingsTotal,
      value: kpi.bookingsTotal,
      breakdown: interpolate(da.kpi.bookingsBreakdown, {
        pending: formatNumber(kpi.bookingsPending, locale),
        confirmed: formatNumber(kpi.bookingsConfirmed, locale),
        cancelled: formatNumber(kpi.bookingsCancelled, locale),
      }),
      icon: CalendarCheck2,
    },
  ];

  return (
    <div className={styles.panel}>
      <div className={styles.headerRow}>
        <div>
          <h1 className={styles.title}>{t.cabinets.admin.pages.dashboard}</h1>
          <p className={styles.subtitle}>{da.subtitle}</p>
        </div>
        <Badge tone="info">{t.cabinets.admin.roleBadge}</Badge>
      </div>

      <div className={styles.kpiGrid}>
        {kpiCards.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className={styles.kpiCard}>
              <div className={styles.kpiHeader}>
                <span>{item.label}</span>
                <Icon size={16} className={styles.kpiIcon} aria-hidden="true" />
              </div>
              <div className={styles.kpiValue}>{formatNumber(item.value, locale)}</div>
              <div className={styles.kpiBreakdown}>{item.breakdown}</div>
            </div>
          );
        })}
      </div>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{da.quickActionsTitle}</h2>
        <div className={styles.quickActionsGrid}>
          <Link to={ROUTES.adminModeration} className={styles.quickActionCard}>
            <span>{da.quickActions.moderation}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link to={ROUTES.adminHotels} className={styles.quickActionCard}>
            <span>{da.quickActions.hotels}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link to={ROUTES.adminUsers} className={styles.quickActionCard}>
            <span>{da.quickActions.users}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link to={ROUTES.adminManagers} className={styles.quickActionCard}>
            <span>{da.quickActions.managers}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link to={ROUTES.adminRoles} className={styles.quickActionCard}>
            <span>{da.quickActions.roles}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link to={ROUTES.adminBookings} className={styles.quickActionCard}>
            <span>{da.quickActions.bookings}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>{da.pendingModerationTitle}</h2>
          <Link to={ROUTES.adminModeration} className={styles.secondaryLink}>
            {da.allModerationLink}
          </Link>
        </div>

        {recentPendingModeration.length === 0 ? (
          <p className={styles.subtitle}>{da.pendingModerationEmpty}</p>
        ) : (
          <div className={styles.list}>
            {recentPendingModeration.map(({ request, hotel, manager }) => (
              <article key={request.id} className={styles.rowCard}>
                <div className={styles.rowMeta}>
                  <div className={styles.cardTitleRow}>
                    <strong>{request.hotelName}</strong>
                    <Badge tone={request.type === 'new_hotel' ? 'info' : 'brand'}>
                      {t.cabinets.admin.moderationRequestTypes[request.type]}
                    </Badge>
                    <ModerationRequestStatusBadge status={request.status} />
                  </div>
                  <p className={styles.cardMeta}>
                    {hotel?.address ? `${hotel.address} · ` : ''}
                    {manager
                      ? interpolate(t.cabinets.admin.moderation.managerLabel, {
                          name: manager.fullName,
                        })
                      : ''}
                  </p>
                  <p className={styles.cardMeta}>
                    {interpolate(t.cabinets.admin.moderation.submittedAt, {
                      date: formatDateUk(request.submittedAt.slice(0, 10)),
                    })}
                  </p>
                </div>

                <div className={styles.rowActions}>
                  <Link
                    to={`/admin/moderation/${request.id}`}
                    className={styles.primaryLink}
                  >
                    {da.reviewRequest}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>{da.recentBookingsTitle}</h2>
          <Link to={ROUTES.adminBookings} className={styles.secondaryLink}>
            {da.allBookingsLink}
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <p className={styles.subtitle}>{da.recentBookingsEmpty}</p>
        ) : (
          <div className={styles.list}>
            {recentBookings.map((booking) => (
              <article key={booking.id} className={styles.rowCard}>
                <div className={styles.rowMeta}>
                  <div className={styles.cardTitleRow}>
                    <span className={styles.mono}>
                      <strong>{booking.code}</strong>
                    </span>
                    <BookingStatusBadge status={booking.status} />
                  </div>
                  <p className={styles.cardMeta}>
                    {booking.hotelName} ·{' '}
                    {formatRoomTitle(booking.roomType, booking.roomNumber, locale)}
                  </p>
                  <p className={styles.cardMeta}>
                    {booking.guest.fullName} · {formatDateUk(booking.checkIn)} –{' '}
                    {formatDateUk(booking.checkOut)} ·{' '}
                    <strong>
                      {formatNumber(booking.totalPrice, locale)} {t.common.currency.uah}
                    </strong>
                  </p>
                </div>

                <div className={styles.rowActions}>
                  {booking.hotelManagerId ? (
                    <Link
                      to={getAdminManagerCabinetPath(
                        booking.hotelManagerId,
                        `bookings/${booking.id}`,
                      )}
                      className={styles.secondaryLink}
                    >
                      {da.openManagerCabinet}
                    </Link>
                  ) : null}
                  <Link to={ROUTES.adminBookings} className={styles.secondaryLink}>
                    {da.allBookingsLink}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
