import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  ImageOff,
  Users,
  Wrench,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useDevSettings } from '@/context/DevSettingsContext';
import { interpolate, uk } from '@/i18n';
import { getServices } from '@/services';
import type { Hotel, Room } from '@/types';
import { formatNumberUk, formatPricePerNight, formatRoomTitle } from '@/utils/formatters';
import {
  countNights,
  formatBookedPeriodUk,
  getActiveOrUpcomingPeriods,
  getTodayInTimezone,
} from '@/utils/stayDates';
import { createBookingFormSchema, type BookingFormValues } from '@/utils/validation';
import styles from './BookingPage.module.css';

export function BookingPage() {
  const { hotelId = '', roomId = '' } = useParams<{
    hotelId: string;
    roomId: string;
  }>();
  const navigate = useNavigate();
  const { settings } = useDevSettings();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<{
    message: string;
    isConflict: boolean;
  } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const todayIso = useMemo(() => getTodayInTimezone(), []);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setNotFound(false);
    setLoadError(null);

    Promise.all([
      getServices().hotels.getById(hotelId),
      getServices().rooms.getById(hotelId, roomId),
    ])
      .then(([hotelData, roomData]) => {
        if (!cancelled) {
          setHotel(hotelData);
          setRoom(roomData);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          if (isApiError(error) && error.status === 404) {
            setNotFound(true);
          } else {
            setLoadError(getUserErrorMessage(error));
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
  }, [hotelId, roomId, settings.dataSource, settings.delayMs, settings.scenario, reloadKey]);

  const schema = useMemo(() => {
    if (!room) return null;
    return createBookingFormSchema(room, todayIso);
  }, [room, todayIso]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    resolver: schema ? zodResolver(schema) : undefined,
    mode: 'onBlur',
    defaultValues: {
      // Agreed rule: checkIn and checkOut start empty.
      checkIn: '',
      checkOut: '',
      guests: 1,
    },
  });

  const checkInValue = watch('checkIn');
  const checkOutValue = watch('checkOut');

  const nights = useMemo(() => {
    const diff = countNights(checkInValue, checkOutValue);
    return diff > 0 ? diff : 0;
  }, [checkInValue, checkOutValue]);

  const onSubmit = async (values: BookingFormValues) => {
    if (!hotel || !room) return;
    setSubmitError(null);

    try {
      const created = await getServices().bookings.create({
        hotelId: hotel.id,
        roomId: room.id,
        checkIn: values.checkIn,
        checkOut: values.checkOut,
        guests: values.guests,
      });
      navigate(`/booking/success/${created.id}`);
    } catch (error: unknown) {
      setSubmitError({
        message: getUserErrorMessage(error),
        isConflict: isApiError(error) && error.status === 409,
      });
    }
  };

  if (isLoading) {
    return <LoadingState />;
  }

  if (notFound) {
    return (
      <EmptyState
        title={uk.hotel.notFoundTitle}
        description={uk.hotel.notFoundDescription}
        action={
          <Link to="/hotels" className={styles.linkButton}>
            {uk.common.actions.backToCatalog}
          </Link>
        }
      />
    );
  }

  if (loadError || !hotel || !room) {
    return (
      <ErrorState
        message={loadError ?? uk.errors.http.unknown}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  const cover = room.images[0];
  const activeBookedPeriods = getActiveOrUpcomingPeriods(room.bookedPeriods, todayIso);
  const isMaintenance = room.operationalStatus === 'maintenance';
  const estimatedTotal = nights * room.pricePerNight;

  return (
    <div className={styles.page}>
      <div className={styles.topNav}>
        <Link to={`/hotels/${hotel.id}/rooms`} className={styles.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{uk.booking.backToRooms}</span>
        </Link>
      </div>

      <h1 className={styles.title}>{uk.booking.title}</h1>

      {settings.dataSource === 'mock' ? (
        <p className={styles.mockBanner}>{uk.booking.mockGuestNotice}</p>
      ) : null}

      <div className={styles.grid}>
        <section className={styles.formCard}>
          {isMaintenance ? (
            <div className={styles.warningAlert} role="alert">
              <Wrench size={18} aria-hidden="true" />
              <div>
                <strong>{uk.booking.maintenanceWarningTitle}</strong>
                <p>{uk.booking.maintenanceWarningText}</p>
              </div>
            </div>
          ) : null}

          {submitError ? (
            <div className={styles.errorAlert} role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <div>
                <strong>
                  {submitError.isConflict
                    ? uk.booking.conflictTitle
                    : uk.common.states.errorTitle}
                </strong>
                <p>{submitError.message}</p>
                {submitError.isConflict ? (
                  <p className={styles.conflictHint}>{uk.booking.conflictHint}</p>
                ) : null}
              </div>
            </div>
          ) : null}

          <form
            className={styles.form}
            onSubmit={handleSubmit(onSubmit)}
            noValidate
          >
            <div className={styles.datesGrid}>
              <label className={styles.field}>
                <span className={styles.label}>{uk.booking.form.checkInLabel}</span>
                <input
                  type="date"
                  min={todayIso}
                  className={styles.input}
                  aria-invalid={Boolean(errors.checkIn)}
                  disabled={isMaintenance || isSubmitting}
                  {...register('checkIn')}
                />
                {errors.checkIn ? (
                  <span className={styles.fieldError}>{errors.checkIn.message}</span>
                ) : null}
              </label>

              <label className={styles.field}>
                <span className={styles.label}>{uk.booking.form.checkOutLabel}</span>
                <input
                  type="date"
                  min={checkInValue || todayIso}
                  className={styles.input}
                  aria-invalid={Boolean(errors.checkOut)}
                  disabled={isMaintenance || isSubmitting}
                  {...register('checkOut')}
                />
                {errors.checkOut ? (
                  <span className={styles.fieldError}>{errors.checkOut.message}</span>
                ) : null}
              </label>
            </div>

            <label className={styles.field}>
              <span className={styles.label}>{uk.booking.form.guestsLabel}</span>
              <input
                type="number"
                min={1}
                max={room.capacity}
                className={styles.input}
                aria-invalid={Boolean(errors.guests)}
                disabled={isMaintenance || isSubmitting}
                {...register('guests')}
              />
              <span className={styles.hint}>
                {interpolate(uk.booking.form.guestsHint, { capacity: room.capacity })}
              </span>
              {errors.guests ? (
                <span className={styles.fieldError}>{errors.guests.message}</span>
              ) : null}
            </label>

            <div className={styles.calculationBox}>
              <div className={styles.calcRow}>
                <span>{uk.booking.summary.pricePerNight}</span>
                <strong>{formatPricePerNight(room.pricePerNight)}</strong>
              </div>
              <div className={styles.calcRow}>
                <span>{uk.booking.summary.nightsLabel}</span>
                <strong>
                  {nights > 0 ? nights : uk.booking.summary.nightsEmpty}
                </strong>
              </div>
              <div className={`${styles.calcRow} ${styles.calcTotal}`}>
                <span>{uk.booking.summary.estimatedTotal}</span>
                <strong>
                  {nights > 0
                    ? `${formatNumberUk(estimatedTotal)} ${uk.common.currency.uah}`
                    : '—'}
                </strong>
              </div>
              <p className={styles.calcHint}>{uk.booking.summary.totalHint}</p>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={isMaintenance || isSubmitting}
            >
              {isSubmitting
                ? uk.booking.form.submittingButton
                : uk.booking.form.submitButton}
            </Button>
          </form>
        </section>

        <aside className={styles.summaryCard} aria-label={uk.booking.roomSummaryTitle}>
          <h2 className={styles.summaryHeading}>{uk.booking.roomSummaryTitle}</h2>

          <div className={styles.roomPhotoWrap}>
            {cover ? (
              <img src={cover.url} alt={cover.alt} className={styles.roomPhoto} />
            ) : (
              <div className={styles.roomPlaceholder}>
                <ImageOff size={24} aria-hidden="true" />
                <span>{uk.rooms.noPhoto}</span>
              </div>
            )}
          </div>

          <div className={styles.roomMeta}>
            <p className={styles.hotelName}>{hotel.name}</p>
            <h3 className={styles.roomTitle}>
              {formatRoomTitle(room.roomType, room.roomNumber)}
            </h3>
            <div className={styles.badges}>
              <Badge tone="neutral">
                <Users size={13} aria-hidden="true" />
                {interpolate(uk.rooms.capacityLabel, { count: room.capacity })}
              </Badge>
              <Badge tone="brand">{formatPricePerNight(room.pricePerNight)}</Badge>
            </div>
          </div>

          {activeBookedPeriods.length > 0 ? (
            <div className={styles.bookedPeriodsBox}>
              <div className={styles.bookedTitleRow}>
                <CalendarClock size={16} aria-hidden="true" />
                <strong>{uk.booking.bookedPeriodsTitle}</strong>
              </div>
              <p className={styles.bookedList}>
                {activeBookedPeriods.map(formatBookedPeriodUk).join(', ')}
              </p>
              <p className={styles.bookedHint}>{uk.booking.bookedPeriodsHint}</p>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
