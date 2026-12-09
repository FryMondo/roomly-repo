import { ArrowLeft, BedDouble, Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { FallbackImage } from '@/components/media/FallbackImage';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { getServices } from '@/services';
import type { HotelAmenityKey, ManagerHotelDetails } from '@/types';
import { ModerationStatusBadge } from '../components/ModerationStatusBadge';
import { useManagerCabinetContext } from '../useManagerCabinetContext';
import styles from '../ManagerPages.module.css';

export function ManagerHotelDetailsPage() {
  const { hotelId = '' } = useParams<{ hotelId: string }>();
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();
  const { effectiveManagerId, buildPath } = useManagerCabinetContext();

  const [details, setDetails] = useState<ManagerHotelDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isForbidden, setIsForbidden] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setNotFound(false);
    setIsForbidden(false);
    setErrorMessage(null);

    getServices()
      .manager.getManagerHotel(effectiveManagerId, hotelId)
      .then((res) => {
        if (!cancelled) setDetails(res);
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
    hotelId,
    user?.id,
    settings.dataSource,
    settings.delayMs,
    settings.scenario,
    reloadKey,
  ]);

  if (isLoading) return <LoadingState />;

  if (isForbidden) {
    return (
      <EmptyState
        title={t.cabinets.manager.errors.forbiddenTitle}
        description={t.cabinets.manager.errors.forbiddenDescription}
        action={
          <Link to={buildPath('hotels')} className={styles.primaryLink}>
            {t.cabinets.manager.hotelDetails.backToHotels}
          </Link>
        }
      />
    );
  }

  if (notFound) {
    return (
      <EmptyState
        title={t.cabinets.manager.hotelDetails.notFoundTitle}
        description={t.cabinets.manager.hotelDetails.notFoundDescription}
        action={
          <Link to={buildPath('hotels')} className={styles.primaryLink}>
            {t.cabinets.manager.hotelDetails.backToHotels}
          </Link>
        }
      />
    );
  }

  if (errorMessage || !details) {
    return (
      <ErrorState
        message={errorMessage ?? t.errors.http.unknown}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  const {
    hotel,
    roomsCount,
    activeRoomsCount,
    maintenanceRoomsCount,
    pendingModerationRequest,
    latestModerationRequest,
  } = details;
  const hd = t.cabinets.manager.hotelDetails;
  const status = hotel.moderationStatus ?? 'approved';

  const activeAmenities = (Object.keys(hotel.amenities) as HotelAmenityKey[]).filter(
    (key) => hotel.amenities[key],
  );
  const contactEntries = Object.entries(hotel.contacts ?? {}).filter(([, value]) =>
    Boolean(value),
  );

  return (
    <div className={styles.panel}>
      <Link to={buildPath('hotels')} className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden="true" />
        <span>{hd.backToHotels}</span>
      </Link>

      <div className={styles.headerRow}>
        <div>
          <div className={styles.cardTitleRow}>
            <h1 className={styles.title}>{hotel.name}</h1>
            <ModerationStatusBadge status={status} />
          </div>
          <p className={styles.subtitle}>{hotel.address}</p>
        </div>

        <div className={styles.headerActions}>
          <Link to={buildPath(`hotels/${hotel.id}/rooms`)} className={styles.secondaryLink}>
            <BedDouble size={15} aria-hidden="true" />
            <span>{t.cabinets.manager.hotels.actions.rooms}</span>
          </Link>
          <Link to={buildPath(`hotels/${hotel.id}/edit`)} className={styles.primaryLink}>
            <Pencil size={15} aria-hidden="true" />
            <span>{t.cabinets.manager.hotels.actions.edit}</span>
          </Link>
        </div>
      </div>

      {status === 'pending_moderation' ? (
        <div className={styles.warningBanner} role="status">
          {hd.pendingNotice}
        </div>
      ) : null}

      {status === 'rejected' ? (
        <div className={styles.dangerBanner} role="alert">
          <strong>{hd.rejectedNotice}</strong>
          {hotel.moderationComment ? (
            <span>
              {hd.rejectedReasonLabel} {hotel.moderationComment}
            </span>
          ) : null}
        </div>
      ) : null}

      {status === 'approved' &&
      !pendingModerationRequest &&
      latestModerationRequest?.type === 'hotel_update' &&
      latestModerationRequest.status === 'rejected' ? (
        <div className={styles.dangerBanner} role="alert">
          <strong>{hd.rejectedUpdateNotice}</strong>
          {latestModerationRequest.comment ? (
            <span>
              {hd.rejectedReasonLabel} {latestModerationRequest.comment}
            </span>
          ) : null}
        </div>
      ) : null}

      {pendingModerationRequest?.type === 'hotel_update' ? (
        <div className={styles.infoBanner} role="status">
          <strong>{hd.pendingUpdateNotice}</strong>
          {pendingModerationRequest.proposedChanges ? (
            <div>
              <div className={styles.cellSub}>{hd.proposedChangesTitle}</div>
              <ul style={{ margin: '0.25rem 0 0', paddingInlineStart: '1.2rem' }}>
                {pendingModerationRequest.proposedChanges.name ? (
                  <li>
                    {t.cabinets.manager.hotelForm.fields.name}:{' '}
                    <strong>{pendingModerationRequest.proposedChanges.name}</strong>
                  </li>
                ) : null}
                {pendingModerationRequest.proposedChanges.address ? (
                  <li>
                    {t.cabinets.manager.hotelForm.fields.street}:{' '}
                    <strong>{pendingModerationRequest.proposedChanges.address}</strong>
                  </li>
                ) : null}
                {pendingModerationRequest.proposedChanges.shortDescription ? (
                  <li>
                    {t.cabinets.manager.hotelForm.fields.shortDescription}:{' '}
                    <strong>{pendingModerationRequest.proposedChanges.shortDescription}</strong>
                  </li>
                ) : null}
                {pendingModerationRequest.proposedChanges.description ? (
                  <li>
                    {t.cabinets.manager.hotelForm.fields.description}
                  </li>
                ) : null}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      <dl className={styles.dl}>
        <div className={styles.dlItem}>
          <dt>{hd.stats.moderationStatus}</dt>
          <dd>{t.cabinets.manager.moderationStatuses[status]}</dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{hd.stats.totalRooms}</dt>
          <dd>{roomsCount}</dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{hd.stats.activeRooms}</dt>
          <dd>{activeRoomsCount}</dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{hd.stats.maintenanceRooms}</dt>
          <dd>{maintenanceRoomsCount}</dd>
        </div>
      </dl>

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
                <dt>
                  {t.hotel.contacts[key as keyof typeof t.hotel.contacts] ?? key}
                </dt>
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
    </div>
  );
}
