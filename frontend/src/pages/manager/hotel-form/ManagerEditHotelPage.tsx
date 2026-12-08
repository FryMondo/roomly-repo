import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { getServices } from '@/services';
import type { ManagerHotelDetails, UpdateHotelInput } from '@/types';
import type { HotelFormValues } from '@/utils/managerValidation';
import { HotelForm } from '../components/HotelForm';
import { useManagerCabinetContext } from '../useManagerCabinetContext';
import styles from '../ManagerPages.module.css';

export function ManagerEditHotelPage() {
  const { hotelId = '' } = useParams<{ hotelId: string }>();
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();
  const navigate = useNavigate();
  const { effectiveManagerId, buildPath } = useManagerCabinetContext();

  const [details, setDetails] = useState<ManagerHotelDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isForbidden, setIsForbidden] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saveBanner, setSaveBanner] = useState<'moderation' | 'saved' | null>(null);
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

  const defaultValues = useMemo<HotelFormValues | null>(() => {
    if (!details) return null;
    const { hotel, pendingModerationRequest } = details;
    const proposed =
      pendingModerationRequest?.type === 'hotel_update'
        ? pendingModerationRequest.proposedChanges
        : undefined;

    return {
      name: proposed?.name ?? hotel.name,
      city: proposed?.city ?? hotel.city,
      district: proposed?.district ?? hotel.district ?? '',
      street: proposed?.street ?? hotel.street ?? '',
      buildingNumber: proposed?.buildingNumber ?? hotel.buildingNumber ?? '',
      shortDescription: proposed?.shortDescription ?? hotel.shortDescription,
      description: proposed?.description ?? hotel.description,
      phone: hotel.contacts?.phone ?? '',
      email: hotel.contacts?.email ?? '',
      website: hotel.contacts?.website ?? '',
      instagram: hotel.contacts?.instagram ?? '',
      telegram: hotel.contacts?.telegram ?? '',
      amenities: { ...hotel.amenities },
      images: hotel.images.map((img) => ({
        url: img.url,
        alt: img.alt,
      })),
    };
  }, [details]);

  const handleSave = async (input: UpdateHotelInput) => {
    setErrorMessage(null);
    setSaveBanner(null);
    try {
      const result = await getServices().manager.updateHotel(effectiveManagerId, hotelId, input);
      setDetails((prev) =>
        prev
          ? {
              ...prev,
              hotel: result.hotel,
              pendingModerationRequest:
                result.moderationRequest ?? prev.pendingModerationRequest,
            }
          : prev,
      );
      setSaveBanner(result.sentToModeration ? 'moderation' : 'saved');
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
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

  if (!details || !defaultValues) {
    return (
      <ErrorState
        message={errorMessage ?? t.errors.http.unknown}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  const hasPendingUpdate = details.pendingModerationRequest?.type === 'hotel_update';

  return (
    <div className={styles.panel}>
      <Link to={buildPath(`hotels/${hotelId}`)} className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden="true" />
        <span>{t.cabinets.manager.rooms.backToHotel}</span>
      </Link>

      <div>
        <h1 className={styles.title}>
          {interpolate(t.cabinets.manager.hotelForm.editTitle, {
            name: details.hotel.name,
          })}
        </h1>
        <p className={styles.subtitle}>{t.cabinets.manager.hotelForm.editSubtitle}</p>
      </div>

      {hasPendingUpdate && saveBanner !== 'moderation' ? (
        <div className={styles.infoBanner} role="status">
          {t.cabinets.manager.hotelForm.pendingUpdatePreloadNotice}
        </div>
      ) : null}

      {saveBanner === 'moderation' ? (
        <div className={styles.warningBanner} role="status">
          {t.cabinets.manager.hotelForm.reModerationNotice}
        </div>
      ) : null}

      {saveBanner === 'saved' ? (
        <div className={styles.successBanner} role="status">
          {t.cabinets.manager.hotelForm.minorSavedNotice}
        </div>
      ) : null}

      <HotelForm
        defaultValues={defaultValues}
        submitLabel={t.cabinets.manager.hotelForm.actions.saveSubmit}
        onSubmitValues={handleSave}
        onCancel={() => navigate(buildPath(`hotels/${hotelId}`))}
        errorMessage={errorMessage}
      />
    </div>
  );
}
