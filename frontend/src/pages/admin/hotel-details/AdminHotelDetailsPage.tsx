import { ArrowLeft, ExternalLink, FileClock, ShieldCheck } from 'lucide-react';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { getAdminManagerCabinetPath, ROUTES } from '@/app/routes';
import { FallbackImage } from '@/components/media/FallbackImage';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { BookingStatusBadge } from '@/pages/manager/components/BookingStatusBadge';
import { ModerationStatusBadge } from '@/pages/manager/components/ModerationStatusBadge';
import { getServices } from '@/services';
import type { AdminHotelDetails, AdminManagerItem, HotelAmenityKey } from '@/types';
import { formatNumber, formatRoomTitle } from '@/utils/formatters';
import { formatDateUk } from '@/utils/stayDates';
import styles from '../AdminPages.module.css';

export function AdminHotelDetailsPage() {
  const { hotelId = '' } = useParams<{ hotelId: string }>();
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { locale, t } = useLocale();
  const roomsCaptionId = useId();

  const [details, setDetails] = useState<AdminHotelDetails | null>(null);
  const [managers, setManagers] = useState<AdminManagerItem[]>([]);
  const [selectedManagerId, setSelectedManagerId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isSavingManager, setIsSavingManager] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setNotFound(false);
    setErrorMessage(null);

    Promise.all([
      getServices().admin.getAdminHotelDetails(hotelId),
      getServices().admin.listManagers(),
    ])
      .then(([hotelDetails, managerList]) => {
        if (!cancelled) {
          setDetails(hotelDetails);
          setManagers(managerList);
          setSelectedManagerId(hotelDetails.hotel.managerId ?? '');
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
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [hotelId, user?.id, settings.dataSource, settings.delayMs, settings.scenario, reloadKey]);

  const handleAssignManager = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedManagerId) return;
    setIsSavingManager(true);
    setFeedbackNotice(null);
    setErrorMessage(null);
    try {
      const updated = await getServices().admin.assignHotelManager(hotelId, selectedManagerId);
      setDetails(updated);
      setSelectedManagerId(updated.hotel.managerId ?? '');
      setFeedbackNotice(t.cabinets.admin.hotelDetails.managerSection.assignedNotice);
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
    } finally {
      setIsSavingManager(false);
    }
  };

  if (isLoading) return <LoadingState />;

  if (notFound) {
    return (
      <EmptyState
        title={t.cabinets.admin.hotelDetails.notFoundTitle}
        description={t.cabinets.admin.hotelDetails.notFoundDescription}
        action={
          <Link to={ROUTES.adminHotels} className={styles.primaryLink}>
            {t.cabinets.admin.hotelDetails.backToHotels}
          </Link>
        }
      />
    );
  }

  if (errorMessage && !details) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  if (!details) return null;

  const { hotel, manager, rooms, recentBookings, pendingModerationRequest } = details;
  const hd = t.cabinets.admin.hotelDetails;
  const isApproved = (hotel.moderationStatus ?? 'approved') === 'approved';
  const activeManagers = managers.filter((m) => !m.user.isBlocked);
  const currentManagerInactive = Boolean(
    manager && (manager.isBlocked || manager.role !== 'HOTEL_STAFF'),
  );

  const activeAmenities = (Object.keys(hotel.amenities) as HotelAmenityKey[]).filter(
    (key) => hotel.amenities[key],
  );
  const contactEntries = Object.entries(hotel.contacts ?? {}).filter(([, value]) =>
    Boolean(value),
  );

  return (
    <div className={styles.panel}>
      <Link to={ROUTES.adminHotels} className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden="true" />
        <span>{hd.backToHotels}</span>
      </Link>

      <div className={styles.headerRow}>
        <div>
          <div className={styles.cardTitleRow}>
            <h1 className={styles.title}>{hotel.name}</h1>
            <ModerationStatusBadge status={hotel.moderationStatus} />
          </div>
          <p className={styles.subtitle}>{hotel.address}</p>
        </div>

        <div className={styles.headerActions}>
          {pendingModerationRequest ? (
            <Link
              to={`/admin/moderation/${pendingModerationRequest.id}`}
              className={styles.primaryLink}
            >
              <FileClock size={15} aria-hidden="true" />
              <span>{hd.openModerationRequest}</span>
            </Link>
          ) : null}
          {isApproved ? (
            <Link to={`/hotels/${hotel.id}`} className={styles.secondaryLink}>
              <ExternalLink size={15} aria-hidden="true" />
              <span>{hd.viewPublic}</span>
            </Link>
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

      {pendingModerationRequest?.type === 'hotel_update' ? (
        <div className={styles.infoBanner} role="status">
          <span>{hd.pendingUpdateBanner}</span>
          <Link
            to={`/admin/moderation/${pendingModerationRequest.id}`}
            className={styles.bannerLink}
          >
            {hd.openModerationRequest}
          </Link>
        </div>
      ) : null}

      <section className={styles.subPanel}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>{hd.managerSection.title}</h2>
          {manager ? (
            <Link
              to={getAdminManagerCabinetPath(manager.id, 'dashboard')}
              className={styles.secondaryLink}
            >
              <ShieldCheck size={15} aria-hidden="true" />
              <span>{hd.managerSection.openCabinet}</span>
            </Link>
          ) : null}
        </div>

        <p className={styles.subtitle}>
          {hd.managerSection.currentLabel}:{' '}
          {manager ? (
            <Link to={`/admin/users/${manager.id}`} className={styles.inlineLink}>
              {manager.fullName} ({manager.email})
            </Link>
          ) : (
            <strong>{hd.managerSection.unassigned}</strong>
          )}
        </p>

        {currentManagerInactive ? (
          <div className={styles.warningBanner} role="status">
            {hd.managerSection.inactiveWarning}
          </div>
        ) : null}

        {activeManagers.length === 0 ? (
          <p className={styles.subtitle}>{hd.managerSection.noActiveManagers}</p>
        ) : (
          <form className={styles.inlineAssignForm} onSubmit={handleAssignManager}>
            <label className={styles.inlineAssignField}>
              <span>{hd.managerSection.selectLabel}</span>
              <select
                value={selectedManagerId}
                onChange={(event) => setSelectedManagerId(event.target.value)}
                className={styles.select}
              >
                <option value="">{hd.managerSection.selectPlaceholder}</option>
                {activeManagers.map((item) => (
                  <option key={item.user.id} value={item.user.id}>
                    {item.user.fullName || item.user.email} ({item.user.email})
                  </option>
                ))}
              </select>
            </label>
            <Button
              type="submit"
              variant="primary"
              disabled={
                isSavingManager ||
                !selectedManagerId ||
                selectedManagerId === (hotel.managerId ?? '')
              }
            >
              {isSavingManager ? hd.managerSection.savingButton : hd.managerSection.saveButton}
            </Button>
          </form>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{hd.sections.description}</h2>
        <p className={styles.proseBlock}>
          <strong>{hd.sections.shortDescription}:</strong> {hotel.shortDescription}
        </p>
        <p className={styles.proseBlock}>{hotel.description}</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{hd.sections.amenities}</h2>
        {activeAmenities.length === 0 ? (
          <p className={styles.subtitle}>{hd.sections.noAmenities}</p>
        ) : (
          <div className={styles.amenitiesBadges}>
            {activeAmenities.map((key) => (
              <Badge key={key} tone="neutral">
                {t.hotel.amenities[key]}
              </Badge>
            ))}
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{hd.sections.contacts}</h2>
        {contactEntries.length === 0 ? (
          <p className={styles.subtitle}>{hd.sections.noContacts}</p>
        ) : (
          <dl className={styles.dl}>
            {contactEntries.map(([key, value]) => (
              <div key={key} className={styles.dlItem}>
                <dt>{t.hotel.contacts[key as keyof typeof t.hotel.contacts] ?? key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{hd.sections.photos}</h2>
        {hotel.images.length === 0 ? (
          <p className={styles.subtitle}>{hd.sections.noPhotos}</p>
        ) : (
          <div className={styles.photoGrid}>
            {hotel.images.map((img) => (
              <figure key={img.id} className={styles.photoTile}>
                <FallbackImage
                  src={img.url}
                  alt={img.alt}
                  fallbackTitle={hotel.name}
                />
              </figure>
            ))}
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          {interpolate(hd.sections.rooms, { count: rooms.length })}
        </h2>
        {rooms.length === 0 ? (
          <p className={styles.subtitle}>{hd.sections.noRooms}</p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={roomsCaptionId}
            className={styles.tableWrapper}
          >
            <table className={styles.table}>
              <caption id={roomsCaptionId} className={styles.tableCaption}>
                {hd.roomsTable.caption}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{hd.roomsTable.number}</th>
                  <th scope="col">{hd.roomsTable.type}</th>
                  <th scope="col">{hd.roomsTable.capacity}</th>
                  <th scope="col">{hd.roomsTable.price}</th>
                  <th scope="col">{hd.roomsTable.status}</th>
                  <th scope="col">{hd.roomsTable.bookedPeriods}</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((room) => (
                  <tr key={room.id}>
                    <th scope="row">№{room.roomNumber}</th>
                    <td data-label={hd.roomsTable.type}>{room.roomType}</td>
                    <td data-label={hd.roomsTable.capacity}>{room.capacity}</td>
                    <td data-label={hd.roomsTable.price}>
                      {formatNumber(room.pricePerNight, locale)} {t.common.currency.uah}
                    </td>
                    <td data-label={hd.roomsTable.status}>
                      <Badge tone={room.operationalStatus === 'active' ? 'success' : 'warning'}>
                        {t.cabinets.manager.roomStatuses[room.operationalStatus]}
                      </Badge>
                    </td>
                    <td data-label={hd.roomsTable.bookedPeriods}>
                      {room.bookedPeriods.length === 0
                        ? hd.roomsTable.noPeriods
                        : room.bookedPeriods
                            .map((p) => `${formatDateUk(p.checkIn)} – ${formatDateUk(p.checkOut)}`)
                            .join(', ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>
            {interpolate(hd.sections.bookings, { count: recentBookings.length })}
          </h2>
          <Link to={ROUTES.adminBookings} className={styles.secondaryLink}>
            {hd.sections.allHotelBookings}
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <p className={styles.subtitle}>{hd.sections.noBookings}</p>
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
                    {formatRoomTitle(booking.roomType, booking.roomNumber, locale)} ·{' '}
                    {booking.guest.fullName} ({booking.guest.email})
                  </p>
                  <p className={styles.cardMeta}>
                    {formatDateUk(booking.checkIn)} – {formatDateUk(booking.checkOut)} ·{' '}
                    <strong>
                      {formatNumber(booking.totalPrice, locale)} {t.common.currency.uah}
                    </strong>
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
