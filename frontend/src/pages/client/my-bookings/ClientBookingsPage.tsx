import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getUserErrorMessage } from '@/api/apiError';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { getServices } from '@/services';
import type { Booking } from '@/types';
import { formatNumber, formatRoomTitle } from '@/utils/formatters';
import { formatDateUk } from '@/utils/stayDates';
import styles from '../ClientPages.module.css';

export function ClientBookingsPage() {
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { locale, t } = useLocale();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setErrorMessage(null);

    getServices()
      .bookings.listMyBookings()
      .then((list) => {
        if (!cancelled) {
          setBookings(list);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setErrorMessage(getUserErrorMessage(error));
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
  }, [settings.dataSource, settings.delayMs, settings.scenario, user?.id, reloadKey]);

  const handleCancel = async (bookingId: string) => {
    setBusyId(bookingId);
    try {
      const updated = await getServices().bookings.cancel(bookingId);
      setBookings((prev) =>
        prev.map((item) => (item.id === bookingId ? updated : item)),
      );
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  if (isLoading) {
    return <LoadingState />;
  }

  if (errorMessage) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  return (
    <div className={styles.panel}>
      <h1 className={styles.title}>{t.cabinets.client.bookingsTitle}</h1>

      {bookings.length === 0 ? (
        <EmptyState
          title={t.cabinets.client.bookingsEmptyTitle}
          description={t.cabinets.client.bookingsEmptyDescription}
          action={
            <Link to="/hotels" className={styles.primaryLink}>
              {t.common.actions.backToCatalog}
            </Link>
          }
        />
      ) : (
        <div className={styles.list}>
          {bookings.map((booking) => {
            const tone =
              booking.status === 'confirmed'
                ? 'success'
                : booking.status === 'cancelled'
                  ? 'danger'
                  : 'warning';

            return (
              <article key={booking.id} className={styles.bookingRow}>
                <div className={styles.bookingMeta}>
                  <div className={styles.bookingTitleRow}>
                    <strong>{booking.hotelName || `#${booking.hotelId}`}</strong>
                    <Badge tone={tone}>{t.booking.statuses[booking.status]}</Badge>
                  </div>
                  <p className={styles.bookingSub}>
                    {formatRoomTitle(booking.roomType, booking.roomNumber, locale)} ·{' '}
                    {formatDateUk(booking.checkIn)} – {formatDateUk(booking.checkOut)}
                  </p>
                  <p className={styles.bookingCode}>
                    {booking.code} ·{' '}
                    {booking.totalPrice > 0
                      ? `${formatNumber(booking.totalPrice, locale)} ${t.common.currency.uah}`
                      : '—'}
                  </p>
                </div>

                <div className={styles.bookingActions}>
                  <Link
                    to={`/client/bookings/${booking.id}`}
                    className={styles.secondaryLink}
                  >
                    {t.cabinets.client.openDetails}
                  </Link>
                  {booking.status !== 'cancelled' ? (
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={busyId === booking.id}
                      onClick={() => void handleCancel(booking.id)}
                    >
                      {t.cabinets.client.cancelBooking}
                    </Button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
