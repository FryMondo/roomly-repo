import {
  ArrowRight,
  BedDouble,
  Building2,
  CalendarCheck2,
  Clock3,
  FileClock,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { getServices } from '@/services';
import type { ManagerBooking, ManagerDashboardData } from '@/types';
import { formatNumber, formatRoomTitle } from '@/utils/formatters';
import { formatDateUk } from '@/utils/stayDates';
import { BookingStatusBadge } from '../components/BookingStatusBadge';
import { ConfirmActionDialog } from '../components/ConfirmActionDialog';
import { useManagerCabinetContext } from '../useManagerCabinetContext';
import styles from '../ManagerPages.module.css';

export function ManagerDashboardPage() {
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { locale, t } = useLocale();
  const { effectiveManagerId, buildPath } = useManagerCabinetContext();

  const [data, setData] = useState<ManagerDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isForbidden, setIsForbidden] = useState(false);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<ManagerBooking | null>(null);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setErrorMessage(null);
    setIsForbidden(false);

    getServices()
      .manager.listManagerDashboard(effectiveManagerId)
      .then((res) => {
        if (!cancelled) setData(res);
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

  const handleConfirm = async (booking: ManagerBooking) => {
    setBusyBookingId(booking.id);
    setFeedbackNotice(null);
    setErrorMessage(null);
    try {
      await getServices().manager.confirmBooking(effectiveManagerId, booking.id);
      setFeedbackNotice(
        interpolate(t.cabinets.manager.bookings.confirmedNotice, { code: booking.code }),
      );
      setReloadKey((prev) => prev + 1);
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleCancelConfirm = async () => {
    if (!cancelTarget) return;
    setBusyBookingId(cancelTarget.id);
    setFeedbackNotice(null);
    setErrorMessage(null);
    try {
      await getServices().manager.cancelManagerBooking(effectiveManagerId, cancelTarget.id);
      setFeedbackNotice(
        interpolate(t.cabinets.manager.bookings.cancelledNotice, { code: cancelTarget.code }),
      );
      setCancelTarget(null);
      setReloadKey((prev) => prev + 1);
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
    } finally {
      setBusyBookingId(null);
    }
  };

  if (isLoading) return <LoadingState />;

  if (isForbidden) {
    return (
      <EmptyState
        title={t.cabinets.manager.errors.forbiddenTitle}
        description={t.cabinets.manager.errors.forbiddenDescription}
      />
    );
  }

  if (errorMessage && !data) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  if (!data) return null;

  const { kpi, recentBookings } = data;
  const dm = t.cabinets.manager.dashboard;

  const kpiCards = [
    { label: dm.kpi.hotelsTotal, value: kpi.hotelsTotal, icon: Building2 },
    { label: dm.kpi.hotelsPending, value: kpi.hotelsPendingModeration, icon: FileClock },
    { label: dm.kpi.roomsActive, value: kpi.roomsActive, icon: BedDouble },
    { label: dm.kpi.roomsMaintenance, value: kpi.roomsMaintenance, icon: Wrench },
    { label: dm.kpi.bookingsPending, value: kpi.bookingsPending, icon: Clock3 },
    { label: dm.kpi.bookingsConfirmed, value: kpi.bookingsConfirmed, icon: CalendarCheck2 },
  ];

  return (
    <div className={styles.panel}>
      <div className={styles.headerRow}>
        <div>
          <h1 className={styles.title}>{t.cabinets.manager.pages.dashboard}</h1>
          <p className={styles.subtitle}>{dm.subtitle}</p>
        </div>
      </div>

      {feedbackNotice ? (
        <div className={styles.successBanner} role="status">
          {feedbackNotice}
        </div>
      ) : null}

      {errorMessage ? (
        <div className={styles.dangerBanner} role="alert">
          {errorMessage}
        </div>
      ) : null}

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
            </div>
          );
        })}
      </div>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{dm.quickActionsTitle}</h2>
        <div className={styles.quickActionsGrid}>
          <Link to={buildPath('hotels')} className={styles.quickActionCard}>
            <span>{dm.quickActions.myHotels}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link to={buildPath('hotels/new')} className={styles.quickActionCard}>
            <span>{dm.quickActions.createHotel}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link to={buildPath('bookings')} className={styles.quickActionCard}>
            <span>{dm.quickActions.bookings}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link to={buildPath('guests')} className={styles.quickActionCard}>
            <span>{dm.quickActions.guests}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>{dm.recentBookingsTitle}</h2>
          <Link to={buildPath('bookings')} className={styles.secondaryLink}>
            {dm.allBookingsLink}
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <p className={styles.subtitle}>{dm.recentBookingsEmpty}</p>
        ) : (
          <div className={styles.list}>
            {recentBookings.map((booking) => (
              <article key={booking.id} className={styles.bookingRow}>
                <div className={styles.bookingMeta}>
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
                    {formatNumber(booking.totalPrice, locale)} {t.common.currency.uah}
                  </p>
                </div>

                <div className={styles.bookingActions}>
                  <Link
                    to={buildPath(`bookings/${booking.id}`)}
                    className={styles.secondaryLink}
                  >
                    {t.cabinets.manager.bookings.actions.details}
                  </Link>
                  {booking.status === 'pending' ? (
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={busyBookingId === booking.id}
                      onClick={() => void handleConfirm(booking)}
                    >
                      {t.cabinets.manager.bookings.actions.confirm}
                    </Button>
                  ) : null}
                  {booking.status !== 'cancelled' ? (
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={busyBookingId === booking.id}
                      onClick={() => setCancelTarget(booking)}
                    >
                      {t.cabinets.manager.bookings.actions.cancel}
                    </Button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <ConfirmActionDialog
        isOpen={cancelTarget !== null}
        title={interpolate(t.cabinets.manager.bookings.confirmCancelDialog.title, {
          code: cancelTarget?.code ?? '',
        })}
        message={interpolate(t.cabinets.manager.bookings.confirmCancelDialog.message, {
          dates: cancelTarget
            ? `${formatDateUk(cancelTarget.checkIn)} – ${formatDateUk(cancelTarget.checkOut)}`
            : '',
        })}
        keepLabel={t.cabinets.manager.bookings.confirmCancelDialog.keepButton}
        confirmLabel={
          busyBookingId
            ? t.cabinets.manager.bookings.confirmCancelDialog.busyButton
            : t.cabinets.manager.bookings.confirmCancelDialog.confirmButton
        }
        isBusy={Boolean(busyBookingId)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => void handleCancelConfirm()}
      />
    </div>
  );
}
