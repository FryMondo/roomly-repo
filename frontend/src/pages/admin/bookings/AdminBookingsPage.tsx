import { ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getUserErrorMessage } from '@/api/apiError';
import { getAdminManagerCabinetPath } from '@/app/routes';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { BookingStatusBadge } from '@/pages/manager/components/BookingStatusBadge';
import { ConfirmActionDialog } from '@/pages/manager/components/ConfirmActionDialog';
import { getServices } from '@/services';
import type { AdminBookingItem, AdminHotelItem, BookingStatus } from '@/types';
import { formatNumber, formatRoomTitle } from '@/utils/formatters';
import { formatDateUk } from '@/utils/stayDates';
import styles from '../AdminPages.module.css';

type StatusFilter = 'all' | BookingStatus;

export function AdminBookingsPage() {
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { locale, t } = useLocale();

  const [bookings, setBookings] = useState<AdminBookingItem[]>([]);
  const [hotels, setHotels] = useState<AdminHotelItem[]>([]);
  const [hotelFilter, setHotelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<AdminBookingItem | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AdminBookingItem | null>(null);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setErrorMessage(null);

    Promise.all([getServices().admin.listAllBookings(), getServices().admin.listAllHotels()])
      .then(([bookingList, hotelList]) => {
        if (!cancelled) {
          setBookings(bookingList);
          setHotels(hotelList);
        }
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

  const filteredBookings = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return bookings.filter((item) => {
      if (hotelFilter !== 'all' && item.hotelId !== hotelFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (needle) {
        const haystack = [
          item.code,
          item.hotelName,
          item.roomNumber,
          item.guest.fullName,
          item.guest.email,
          item.guest.phone ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [bookings, hotelFilter, statusFilter, searchQuery]);

  const handleConfirmBooking = async () => {
    if (!confirmTarget) return;
    setBusyBookingId(confirmTarget.id);
    setFeedbackNotice(null);
    setErrorMessage(null);
    try {
      const updated = await getServices().admin.confirmAdminBooking(confirmTarget.id);
      setBookings((prev) =>
        prev.map((item) => (item.id === confirmTarget.id ? updated : item)),
      );
      setFeedbackNotice(
        interpolate(t.cabinets.admin.bookings.confirmedNotice, { code: confirmTarget.code }),
      );
      setConfirmTarget(null);
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
      setConfirmTarget(null);
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleCancelBooking = async () => {
    if (!cancelTarget) return;
    setBusyBookingId(cancelTarget.id);
    setFeedbackNotice(null);
    setErrorMessage(null);
    try {
      const updated = await getServices().admin.cancelAdminBooking(cancelTarget.id);
      setBookings((prev) =>
        prev.map((item) => (item.id === cancelTarget.id ? updated : item)),
      );
      setFeedbackNotice(
        interpolate(t.cabinets.admin.bookings.cancelledNotice, { code: cancelTarget.code }),
      );
      setCancelTarget(null);
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
      setCancelTarget(null);
    } finally {
      setBusyBookingId(null);
    }
  };

  if (isLoading) return <LoadingState />;

  if (errorMessage && bookings.length === 0) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  const ab = t.cabinets.admin.bookings;

  return (
    <div className={styles.panel}>
      <div>
        <h1 className={styles.title}>{t.cabinets.admin.pages.bookings}</h1>
        <p className={styles.subtitle}>{ab.subtitle}</p>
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

      {bookings.length > 0 ? (
        <search className={styles.filterBar}>
          <label className={styles.filterField}>
            <span>{ab.filters.hotelLabel}</span>
            <select
              value={hotelFilter}
              onChange={(event) => setHotelFilter(event.target.value)}
              className={styles.select}
            >
              <option value="all">{ab.filters.allHotels}</option>
              {hotels.map((item) => (
                <option key={item.hotel.id} value={item.hotel.id}>
                  {item.hotel.name}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.filterField}>
            <span>{ab.filters.statusLabel}</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              className={styles.select}
            >
              <option value="all">{ab.filters.allStatuses}</option>
              <option value="pending">{t.booking.statuses.pending}</option>
              <option value="confirmed">{t.booking.statuses.confirmed}</option>
              <option value="cancelled">{t.booking.statuses.cancelled}</option>
            </select>
          </label>

          <label className={styles.filterField}>
            <span>{ab.filters.searchLabel}</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={ab.filters.searchPlaceholder}
              className={styles.input}
            />
          </label>
        </search>
      ) : null}

      {bookings.length === 0 ? (
        <EmptyState title={ab.emptyTitle} description={ab.emptyDescription} />
      ) : filteredBookings.length === 0 ? (
        <EmptyState title={ab.emptyFilteredTitle} description={ab.emptyFilteredDescription} />
      ) : (
        <div className={styles.list}>
          {filteredBookings.map((booking) => (
            <article key={booking.id} className={styles.rowCard}>
              <div className={styles.rowMeta}>
                <div className={styles.cardTitleRow}>
                  <span className={styles.mono}>
                    <strong>{booking.code}</strong>
                  </span>
                  <BookingStatusBadge status={booking.status} />
                </div>
                <p className={styles.cardMeta}>
                  <Link to={`/admin/hotels/${booking.hotelId}`} className={styles.inlineLink}>
                    {booking.hotelName}
                  </Link>{' '}
                  · {formatRoomTitle(booking.roomType, booking.roomNumber, locale)}
                  {booking.hotelManagerName
                    ? ` · ${ab.managerLabel}: ${booking.hotelManagerName}`
                    : ''}
                </p>
                <p className={styles.cardMeta}>
                  {ab.guestLabel}:{' '}
                  <Link to={`/admin/users/${booking.userId}`} className={styles.inlineLink}>
                    {booking.guest.fullName}
                  </Link>{' '}
                  ({booking.guest.email})
                </p>
                <p className={styles.cardMeta}>
                  {formatDateUk(booking.checkIn)} – {formatDateUk(booking.checkOut)} ·{' '}
                  {interpolate(ab.nightsLabel, { count: booking.nights })} ·{' '}
                  {interpolate(ab.guestsLabel, { count: booking.guests })} ·{' '}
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
                    <ShieldCheck size={14} aria-hidden="true" />
                    <span>{ab.actions.openManagerCabinet}</span>
                  </Link>
                ) : null}
                {booking.status === 'pending' ? (
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={busyBookingId === booking.id}
                    onClick={() => setConfirmTarget(booking)}
                  >
                    {ab.actions.confirm}
                  </Button>
                ) : null}
                {booking.status !== 'cancelled' ? (
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={busyBookingId === booking.id}
                    onClick={() => setCancelTarget(booking)}
                  >
                    {ab.actions.cancel}
                  </Button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmActionDialog
        isOpen={confirmTarget !== null}
        title={interpolate(ab.confirmConfirmDialog.title, {
          code: confirmTarget?.code ?? '',
        })}
        message={interpolate(ab.confirmConfirmDialog.message, {
          guest: confirmTarget?.guest.fullName ?? '',
        })}
        keepLabel={ab.confirmConfirmDialog.keepButton}
        confirmLabel={
          busyBookingId
            ? ab.confirmConfirmDialog.busyButton
            : ab.confirmConfirmDialog.confirmButton
        }
        confirmVariant="primary"
        isBusy={Boolean(busyBookingId)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={() => void handleConfirmBooking()}
      />

      <ConfirmActionDialog
        isOpen={cancelTarget !== null}
        title={interpolate(ab.confirmCancelDialog.title, {
          code: cancelTarget?.code ?? '',
        })}
        message={interpolate(ab.confirmCancelDialog.message, {
          dates: cancelTarget
            ? `${formatDateUk(cancelTarget.checkIn)} – ${formatDateUk(cancelTarget.checkOut)}`
            : '',
        })}
        keepLabel={ab.confirmCancelDialog.keepButton}
        confirmLabel={
          busyBookingId
            ? ab.confirmCancelDialog.busyButton
            : ab.confirmCancelDialog.confirmButton
        }
        confirmVariant="danger"
        isBusy={Boolean(busyBookingId)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => void handleCancelBooking()}
      />
    </div>
  );
}
