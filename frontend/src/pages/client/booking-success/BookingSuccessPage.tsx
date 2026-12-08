import { CheckCircle2, Clock3, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { getServices } from '@/services';
import type { Booking } from '@/types';
import { formatNumber, formatRoomTitle } from '@/utils/formatters';
import { formatDateUk } from '@/utils/stayDates';
import styles from './BookingSuccessPage.module.css';

export function BookingSuccessPage() {
  const { bookingId = '' } = useParams<{ bookingId: string }>();
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { locale, t } = useLocale();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setNotFound(false);
    setErrorMessage(null);

    getServices()
      .bookings.getById(bookingId)
      .then((data) => {
        if (!cancelled) {
          setBooking(data);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          if (isApiError(error) && error.status === 404) {
            setNotFound(true);
          } else {
            setErrorMessage(getUserErrorMessage(error));
          }
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [bookingId, settings.dataSource, settings.delayMs, settings.scenario, user?.id, reloadKey]);

  if (isLoading) {
    return <LoadingState />;
  }

  if (notFound) {
    return (
      <EmptyState
        title={t.booking.success.notFoundTitle}
        description={t.booking.success.notFoundDescription}
        action={
          <Link to="/hotels" className={styles.primaryLink}>
            {t.booking.success.toCatalog}
          </Link>
        }
      />
    );
  }

  if (errorMessage || !booking) {
    return (
      <ErrorState
        message={errorMessage ?? t.errors.http.unknown}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  const statusTone =
    booking.status === 'confirmed'
      ? 'success'
      : booking.status === 'cancelled'
        ? 'danger'
        : 'warning';

  const subtitle =
    booking.status === 'confirmed'
      ? t.booking.success.confirmedSubtitle
      : booking.status === 'cancelled'
        ? t.booking.success.cancelledSubtitle
        : t.booking.success.pendingSubtitle;

  const statusIconClass =
    booking.status === 'confirmed'
      ? styles.iconSuccess
      : booking.status === 'cancelled'
        ? styles.iconDanger
        : styles.iconWarning;

  return (
    <section className={styles.card}>
      <div className={styles.header}>
        <span className={`${styles.iconWrap} ${statusIconClass}`} aria-hidden="true">
          {booking.status === 'confirmed' ? (
            <CheckCircle2 size={32} />
          ) : booking.status === 'cancelled' ? (
            <XCircle size={32} />
          ) : (
            <Clock3 size={32} />
          )}
        </span>
        <div>
          <h1 className={styles.title}>{t.booking.success.title}</h1>
          <p className={styles.subtitle}>{subtitle}</p>
        </div>
      </div>

      <dl className={styles.detailsGrid}>
        <div className={styles.detailItem}>
          <dt>{t.booking.success.bookingCodeLabel}</dt>
          <dd className={styles.mono}>{booking.code}</dd>
        </div>

        <div className={styles.detailItem}>
          <dt>{t.booking.success.statusLabel}</dt>
          <dd>
            <Badge tone={statusTone}>{t.booking.statuses[booking.status]}</Badge>
          </dd>
        </div>

        <div className={styles.detailItem}>
          <dt>{t.booking.success.hotelLabel}</dt>
          <dd>{booking.hotelName || `#${booking.hotelId}`}</dd>
        </div>

        <div className={styles.detailItem}>
          <dt>{t.booking.success.roomLabel}</dt>
          <dd>{formatRoomTitle(booking.roomType, booking.roomNumber, locale)}</dd>
        </div>

        <div className={styles.detailItem}>
          <dt>{t.booking.success.datesLabel}</dt>
          <dd>
            {formatDateUk(booking.checkIn)} – {formatDateUk(booking.checkOut)}
          </dd>
        </div>

        <div className={styles.detailItem}>
          <dt>{t.booking.success.nightsLabel}</dt>
          <dd>
            {interpolate(t.booking.success.nightsCount, { count: booking.nights })}
          </dd>
        </div>

        <div className={styles.detailItem}>
          <dt>{t.booking.success.guestsLabel}</dt>
          <dd>{booking.guests}</dd>
        </div>

        <div className={styles.detailItem}>
          <dt>{t.booking.success.totalLabel}</dt>
          <dd>
            {booking.totalPrice > 0
              ? `${formatNumber(booking.totalPrice, locale)} ${t.common.currency.uah}`
              : '—'}
          </dd>
        </div>
      </dl>

      <div className={styles.actions}>
        <Link to="/hotels" className={styles.primaryLink}>
          {t.booking.success.toCatalog}
        </Link>
        <Link to="/client/bookings" className={styles.secondaryLink}>
          {t.booking.success.toMyBookings}
        </Link>
      </div>
    </section>
  );
}
