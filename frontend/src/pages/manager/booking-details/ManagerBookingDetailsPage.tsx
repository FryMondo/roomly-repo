import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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
import type { ManagerBooking } from '@/types';
import { formatNumber, formatRoomTitle } from '@/utils/formatters';
import { formatPhoneDisplay } from '@/utils/phone';
import { formatDateUk } from '@/utils/stayDates';
import { BookingStatusBadge } from '../components/BookingStatusBadge';
import { ConfirmActionDialog } from '../components/ConfirmActionDialog';
import { useManagerCabinetContext } from '../useManagerCabinetContext';
import styles from '../ManagerPages.module.css';

export function ManagerBookingDetailsPage() {
  const { bookingId = '' } = useParams<{ bookingId: string }>();
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { locale, t } = useLocale();
  const { effectiveManagerId, buildPath } = useManagerCabinetContext();

  const [booking, setBooking] = useState<ManagerBooking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isForbidden, setIsForbidden] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setNotFound(false);
    setIsForbidden(false);
    setErrorMessage(null);

    getServices()
      .manager.getManagerBooking(effectiveManagerId, bookingId)
      .then((res) => {
        if (!cancelled) setBooking(res);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          if (isApiError(error) && error.status === 404) {
            setNotFound(true);
          } else if (isApiError(error) && error.status === 403) {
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
    bookingId,
    user?.id,
    settings.dataSource,
    settings.delayMs,
    settings.scenario,
    reloadKey,
  ]);

  const handleConfirm = async () => {
    if (!booking) return;
    setIsBusy(true);
    setFeedbackNotice(null);
    setErrorMessage(null);
    try {
      const updated = await getServices().manager.confirmBooking(effectiveManagerId, booking.id);
      setBooking(updated);
      setFeedbackNotice(
        interpolate(t.cabinets.manager.bookings.confirmedNotice, { code: updated.code }),
      );
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  };

  const handleCancelConfirm = async () => {
    if (!booking) return;
    setIsBusy(true);
    setFeedbackNotice(null);
    setErrorMessage(null);
    try {
      const updated = await getServices().manager.cancelManagerBooking(
        effectiveManagerId,
        booking.id,
      );
      setBooking(updated);
      setCancelOpen(false);
      setFeedbackNotice(
        interpolate(t.cabinets.manager.bookings.cancelledNotice, { code: updated.code }),
      );
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  };

  if (isLoading) return <LoadingState />;

  if (isForbidden) {
    return (
      <EmptyState
        title={t.cabinets.manager.errors.forbiddenTitle}
        description={t.cabinets.manager.errors.forbiddenDescription}
        action={
          <Link to={buildPath('bookings')} className={styles.primaryLink}>
            {t.cabinets.manager.bookingDetails.backToBookings}
          </Link>
        }
      />
    );
  }

  if (notFound) {
    return (
      <EmptyState
        title={t.cabinets.manager.bookingDetails.notFoundTitle}
        description={t.cabinets.manager.bookingDetails.notFoundDescription}
        action={
          <Link to={buildPath('bookings')} className={styles.primaryLink}>
            {t.cabinets.manager.bookingDetails.backToBookings}
          </Link>
        }
      />
    );
  }

  if (errorMessage && !booking) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  if (!booking) return null;

  const bd = t.cabinets.manager.bookingDetails;
  const mb = t.cabinets.manager.bookings;

  return (
    <div className={styles.panel}>
      <Link to={buildPath('bookings')} className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden="true" />
        <span>{bd.backToBookings}</span>
      </Link>

      <div className={styles.headerRow}>
        <div className={styles.cardTitleRow}>
          <h1 className={styles.title}>{t.cabinets.manager.pages.bookingDetails}</h1>
          <BookingStatusBadge status={booking.status} />
        </div>

        <div className={styles.headerActions}>
          {booking.status === 'pending' ? (
            <Button
              variant="primary"
              disabled={isBusy}
              onClick={() => void handleConfirm()}
            >
              {mb.actions.confirm}
            </Button>
          ) : null}
          {booking.status !== 'cancelled' ? (
            <Button
              variant="danger"
              disabled={isBusy}
              onClick={() => setCancelOpen(true)}
            >
              {mb.actions.cancel}
            </Button>
          ) : null}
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

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{bd.bookingSection}</h2>
        <dl className={styles.dl}>
          <div className={styles.dlItem}>
            <dt>{bd.fields.code}</dt>
            <dd className={styles.mono}>{booking.code}</dd>
          </div>
          <div className={styles.dlItem}>
            <dt>{bd.fields.hotel}</dt>
            <dd>{booking.hotelName}</dd>
          </div>
          <div className={styles.dlItem}>
            <dt>{bd.fields.room}</dt>
            <dd>{formatRoomTitle(booking.roomType, booking.roomNumber, locale)}</dd>
          </div>
          <div className={styles.dlItem}>
            <dt>{bd.fields.dates}</dt>
            <dd>
              {formatDateUk(booking.checkIn)} – {formatDateUk(booking.checkOut)}
            </dd>
          </div>
          <div className={styles.dlItem}>
            <dt>{bd.fields.nights}</dt>
            <dd>{booking.nights}</dd>
          </div>
          <div className={styles.dlItem}>
            <dt>{bd.fields.guests}</dt>
            <dd>{booking.guests}</dd>
          </div>
          <div className={styles.dlItem}>
            <dt>{bd.fields.total}</dt>
            <dd>
              {formatNumber(booking.totalPrice, locale)} {t.common.currency.uah}
            </dd>
          </div>
          <div className={styles.dlItem}>
            <dt>{bd.fields.createdAt}</dt>
            <dd>
              {new Date(booking.createdAt).toLocaleDateString(
                locale === 'uk' ? 'uk-UA' : 'en-US',
              )}
            </dd>
          </div>
        </dl>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{bd.guestSection}</h2>
        <dl className={styles.dl}>
          <div className={styles.dlItem}>
            <dt>{bd.fields.guestName}</dt>
            <dd>{booking.guest.fullName}</dd>
          </div>
          <div className={styles.dlItem}>
            <dt>{bd.fields.guestEmail}</dt>
            <dd>{booking.guest.email}</dd>
          </div>
          <div className={styles.dlItem}>
            <dt>{bd.fields.guestPhone}</dt>
            <dd>
              {booking.guest.phone
                ? formatPhoneDisplay(booking.guest.phone)
                : bd.notProvided}
            </dd>
          </div>
          <div className={styles.dlItem}>
            <dt>{bd.fields.guestTelegram}</dt>
            <dd>{booking.guest.telegram || bd.notProvided}</dd>
          </div>
        </dl>
      </section>

      <ConfirmActionDialog
        isOpen={cancelOpen}
        title={interpolate(mb.confirmCancelDialog.title, { code: booking.code })}
        message={interpolate(mb.confirmCancelDialog.message, {
          dates: `${formatDateUk(booking.checkIn)} – ${formatDateUk(booking.checkOut)}`,
        })}
        keepLabel={mb.confirmCancelDialog.keepButton}
        confirmLabel={
          isBusy ? mb.confirmCancelDialog.busyButton : mb.confirmCancelDialog.confirmButton
        }
        isBusy={isBusy}
        onClose={() => setCancelOpen(false)}
        onConfirm={() => void handleCancelConfirm()}
      />
    </div>
  );
}
