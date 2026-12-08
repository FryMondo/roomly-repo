import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useDevSettings } from '@/context/DevSettingsContext';
import { uk } from '@/i18n';
import { getServices } from '@/services';
import type { Booking } from '@/types';
import { formatNumberUk, formatRoomTitle } from '@/utils/formatters';
import { formatDateUk } from '@/utils/stayDates';
import styles from '../ClientPages.module.css';

export function ClientBookingDetailsPage() {
  const { bookingId = '' } = useParams<{ bookingId: string }>();
  const { settings } = useDevSettings();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setNotFound(false);
    setErrorMessage(null);

    getServices()
      .bookings.getById(bookingId)
      .then((data) => {
        if (!cancelled) setBooking(data);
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
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [bookingId, settings.dataSource, settings.delayMs, settings.scenario, reloadKey]);

  const handleCancel = async () => {
    if (!booking) return;
    setIsCancelling(true);
    try {
      const updated = await getServices().bookings.cancel(booking.id);
      setBooking(updated);
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
    } finally {
      setIsCancelling(false);
    }
  };

  if (isLoading) return <LoadingState />;

  if (notFound) {
    return (
      <EmptyState
        title={uk.booking.success.notFoundTitle}
        description={uk.booking.success.notFoundDescription}
        action={
          <Link to="/client/bookings" className={styles.primaryLink}>
            {uk.cabinets.client.bookingsTitle}
          </Link>
        }
      />
    );
  }

  if (errorMessage || !booking) {
    return (
      <ErrorState
        message={errorMessage ?? uk.errors.http.unknown}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  const tone =
    booking.status === 'confirmed'
      ? 'success'
      : booking.status === 'cancelled'
        ? 'danger'
        : 'warning';

  return (
    <div className={styles.panel}>
      <Link to="/client/bookings" className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden="true" />
        <span>{uk.cabinets.client.bookingsTitle}</span>
      </Link>

      <div className={styles.headerRow}>
        <h1 className={styles.title}>{uk.cabinets.client.bookingDetailsTitle}</h1>
        <Badge tone={tone}>{uk.booking.statuses[booking.status]}</Badge>
      </div>

      <dl className={styles.dl}>
        <div className={styles.dlItem}>
          <dt>{uk.booking.success.bookingCodeLabel}</dt>
          <dd className={styles.mono}>{booking.code}</dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{uk.booking.success.hotelLabel}</dt>
          <dd>{booking.hotelName || `#${booking.hotelId}`}</dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{uk.booking.success.roomLabel}</dt>
          <dd>{formatRoomTitle(booking.roomType, booking.roomNumber)}</dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{uk.booking.success.datesLabel}</dt>
          <dd>
            {formatDateUk(booking.checkIn)} – {formatDateUk(booking.checkOut)}
          </dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{uk.booking.success.guestsLabel}</dt>
          <dd>{booking.guests}</dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{uk.booking.success.totalLabel}</dt>
          <dd>
            {booking.totalPrice > 0
              ? `${formatNumberUk(booking.totalPrice)} ${uk.common.currency.uah}`
              : '—'}
          </dd>
        </div>
      </dl>

      {booking.status !== 'cancelled' ? (
        <div>
          <Button
            variant="danger"
            disabled={isCancelling}
            onClick={() => void handleCancel()}
          >
            {uk.cabinets.client.cancelBooking}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
