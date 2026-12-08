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
import { getServices } from '@/services';
import type { CreateRoomInput, ManagerHotelDetails } from '@/types';
import type { RoomFormValues } from '@/utils/managerValidation';
import { buildEmptyRoomAmenities, RoomForm } from '../components/RoomForm';
import { useManagerCabinetContext } from '../useManagerCabinetContext';
import styles from '../ManagerPages.module.css';

export function ManagerCreateRoomPage() {
  const { hotelId = '' } = useParams<{ hotelId: string }>();
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();
  const navigate = useNavigate();
  const { effectiveManagerId, buildPath } = useManagerCabinetContext();

  const [hotelDetails, setHotelDetails] = useState<ManagerHotelDetails | null>(null);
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
        if (!cancelled) setHotelDetails(res);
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

  const defaultValues = useMemo<RoomFormValues>(
    () => ({
      roomNumber: '',
      roomType: 'Standard',
      capacity: 2,
      areaSqm: '',
      pricePerNight: 2000,
      description: '',
      operationalStatus: 'active',
      amenities: buildEmptyRoomAmenities(),
      images: [],
    }),
    [],
  );

  const handleCreate = async (input: CreateRoomInput) => {
    setErrorMessage(null);
    try {
      await getServices().manager.createRoom(effectiveManagerId, hotelId, input);
      navigate(buildPath(`hotels/${hotelId}/rooms`), { replace: true });
    } catch (error: unknown) {
      if (isApiError(error) && error.code === 'ROOM_NUMBER_TAKEN') {
        throw error;
      }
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

  if (!hotelDetails) {
    return (
      <ErrorState
        message={errorMessage ?? t.errors.http.unknown}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  return (
    <div className={styles.panel}>
      <Link to={buildPath(`hotels/${hotelId}/rooms`)} className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden="true" />
        <span>{t.cabinets.manager.roomForm.backToRooms}</span>
      </Link>

      <div>
        <h1 className={styles.title}>{t.cabinets.manager.roomForm.createTitle}</h1>
        <p className={styles.subtitle}>
          {hotelDetails.hotel.name} · {t.cabinets.manager.roomForm.createSubtitle}
        </p>
      </div>

      <RoomForm
        defaultValues={defaultValues}
        submitLabel={t.cabinets.manager.roomForm.actions.createSubmit}
        onSubmitValues={handleCreate}
        onCancel={() => navigate(buildPath(`hotels/${hotelId}/rooms`))}
        errorMessage={errorMessage}
      />
    </div>
  );
}
