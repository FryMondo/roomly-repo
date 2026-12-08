import { X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
import type { BookingStatus, ManagerBooking, ManagerHotelItem } from '@/types';
import { formatNumber, formatRoomTitle } from '@/utils/formatters';
import { formatDateUk } from '@/utils/stayDates';
import { BookingStatusBadge } from '../components/BookingStatusBadge';
import { ConfirmActionDialog } from '../components/ConfirmActionDialog';
import { useManagerCabinetContext } from '../useManagerCabinetContext';
import styles from '../ManagerPages.module.css';

type StatusFilter = 'all' | BookingStatus;

export function ManagerBookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { locale, t } = useLocale();
  const { effectiveManagerId, buildPath } = useManagerCabinetContext();

  const guestIdParam = searchParams.get('guest') ?? undefined;

  const [bookings, setBookings] = useState<ManagerBooking[]>([]);
  const [hotels, setHotels] = useState<ManagerHotelItem[]>([]);
  const [hotelFilter, setHotelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isForbidden, setIsForbidden] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<ManagerBooking | null>(null);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setIsForbidden(false);
    setErrorMessage(null);

    Promise.all([
      getServices().manager.listManagerHotels(effectiveManagerId),
      getServices().manager.listManagerBookings(effectiveManagerId, {
        guestId: guestIdParam,
      }),
    ])
      .then(([hotelList, bookingList]) => {
        if (!cancelled) {
          setHotels(hotelList);
          setBookings(bookingList);
        }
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
    guestIdParam,
    user?.id,
    settings.dataSource,
    settings.delayMs,
    settings.scenario,
    reloadKey,
  ]);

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

  const guestNameForChip = useMemo(() => {
    if (!guestIdParam) return '';
    return bookings[0]?.guest.fullName ?? guestIdParam;
  }, [bookings, guestIdParam]);

  const clearGuestFilter = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('guest');
    setSearchParams(next);
  };

  const handleConfirm = async (booking: ManagerBooking) => {
    setBusyBookingId(booking.id);
    setFeedbackNotice(null);
    setErrorMessage(null);
    try {
      const updated = await getServices().manager.confirmBooking(effectiveManagerId, booking.id);
      setBookings((prev) => prev.map((item) => (item.id === booking.id ? updated : item)));
      setFeedbackNotice(
        interpolate(t.cabinets.manager.bookings.confirmedNotice, { code: booking.code }),
      );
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
      const updated = await getServices().manager.cancelManagerBooking(
        effectiveManagerId,
        cancelTarget.id,
      );
      setBookings((prev) =>
        prev.map((item) => (item.id === cancelTarget.id ? updated : item)),
      );
      setFeedbackNotice(
        interpolate(t.cabinets.manager.bookings.cancelledNotice, { code: cancelTarget.code }),
      );
      setCancelTarget(null);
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

  if (errorMessage && bookings.length === 0) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  const mb = t.cabinets.manager.bookings;

  return (
    <div className={styles.panel}>
      <div>
        <h1 className={styles.title}>{t.cabinets.manager.pages.bookings}</h1>
        <p className={styles.subtitle}>{mb.subtitle}</p>
      </div>

      {guestIdParam ? (
        <div className={styles.guestChipRow}>
          <span>{interpolate(mb.filters.guestChip, { name: guestNameForChip })}</span>
          <Button type="button" variant="ghost" size="sm" onClick={clearGuestFilter}>
            <X size={14} aria-hidden="true" />
            <span>{mb.filters.clearGuest}</span>
          </Button>
        </div>
      ) : null}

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
            <span>{mb.filters.hotelLabel}</span>
            <select
              value={hotelFilter}
              onChange={(event) => setHotelFilter(event.target.value)}
              className={styles.select}
            >
              <option value="all">{mb.filters.allHotels}</option>
              {hotels.map((item) => (
                <option key={item.hotel.id} value={item.hotel.id}>
                  {item.hotel.name}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.filterField}>
            <span>{mb.filters.statusLabel}</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              className={styles.select}
            >
              <option value="all">{mb.filters.allStatuses}</option>
              <option value="pending">{t.booking.statuses.pending}</option>
              <option value="confirmed">{t.booking.statuses.confirmed}</option>
              <option value="cancelled">{t.booking.statuses.cancelled}</option>
            </select>
          </label>

          <label className={styles.filterField}>
            <span>{mb.filters.searchLabel}</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={mb.filters.searchPlaceholder}
              className={styles.input}
            />
          </label>
        </search>
      ) : null}

      {bookings.length === 0 ? (
        <EmptyState title={mb.emptyTitle} description={mb.emptyDescription} />
      ) : filteredBookings.length === 0 ? (
        <EmptyState title={mb.emptyFilteredTitle} description={mb.emptyFilteredDescription} />
      ) : (
        <div className={styles.list}>
          {filteredBookings.map((booking) => (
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
                  {mb.guestLabel}: <strong>{booking.guest.fullName}</strong> ({booking.guest.email})
                </p>
                <p className={styles.cardMeta}>
                  {formatDateUk(booking.checkIn)} – {formatDateUk(booking.checkOut)} ·{' '}
                  {interpolate(mb.nightsLabel, { count: booking.nights })} ·{' '}
                  {interpolate(mb.guestsLabel, { count: booking.guests })} ·{' '}
                  <strong>
                    {formatNumber(booking.totalPrice, locale)} {t.common.currency.uah}
                  </strong>
                </p>
              </div>

              <div className={styles.bookingActions}>
                <Link
                  to={buildPath(`bookings/${booking.id}`)}
                  className={styles.secondaryLink}
                >
                  {mb.actions.details}
                </Link>
                {booking.status === 'pending' ? (
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={busyBookingId === booking.id}
                    onClick={() => void handleConfirm(booking)}
                  >
                    {mb.actions.confirm}
                  </Button>
                ) : null}
                {booking.status !== 'cancelled' ? (
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={busyBookingId === booking.id}
                    onClick={() => setCancelTarget(booking)}
                  >
                    {mb.actions.cancel}
                  </Button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmActionDialog
        isOpen={cancelTarget !== null}
        title={interpolate(mb.confirmCancelDialog.title, {
          code: cancelTarget?.code ?? '',
        })}
        message={interpolate(mb.confirmCancelDialog.message, {
          dates: cancelTarget
            ? `${formatDateUk(cancelTarget.checkIn)} – ${formatDateUk(cancelTarget.checkOut)}`
            : '',
        })}
        keepLabel={mb.confirmCancelDialog.keepButton}
        confirmLabel={
          busyBookingId
            ? mb.confirmCancelDialog.busyButton
            : mb.confirmCancelDialog.confirmButton
        }
        isBusy={Boolean(busyBookingId)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => void handleCancelConfirm()}
      />
    </div>
  );
}
