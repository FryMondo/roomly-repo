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
import type { Room, UpdateRoomInput } from '@/types';
import type { RoomFormValues } from '@/utils/managerValidation';
import { RoomForm } from '../components/RoomForm';
import { useManagerCabinetContext } from '../useManagerCabinetContext';
import styles from '../ManagerPages.module.css';

export function ManagerEditRoomPage() {
  const { hotelId = '', roomId = '' } = useParams<{ hotelId: string; roomId: string }>();
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();
  const navigate = useNavigate();
  const { effectiveManagerId, buildPath } = useManagerCabinetContext();

  const [room, setRoom] = useState<Room | null>(null);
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
      .manager.listManagerRooms(effectiveManagerId, hotelId)
      .then((rooms) => {
        if (cancelled) return;
        const found = rooms.find((item) => item.id === roomId);
        if (!found) {
          setNotFound(true);
        } else {
          setRoom(found);
        }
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
    roomId,
    user?.id,
    settings.dataSource,
    settings.delayMs,
    settings.scenario,
    reloadKey,
  ]);

  const defaultValues = useMemo<RoomFormValues | null>(() => {
    if (!room) return null;
    return {
      roomNumber: room.roomNumber,
      roomType: room.roomType,
      capacity: room.capacity,
      areaSqm: room.areaSqm ?? '',
      pricePerNight: room.pricePerNight,
      description: room.description ?? '',
      operationalStatus: room.operationalStatus,
      amenities: { ...room.amenities },
      images: room.images.map((img) => ({
        url: img.url,
        alt: img.alt,
      })),
    };
  }, [room]);

  const handleSave = async (input: UpdateRoomInput) => {
    setErrorMessage(null);
    try {
      await getServices().manager.updateRoom(effectiveManagerId, hotelId, roomId, input);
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
          <Link to={buildPath(`hotels/${hotelId}/rooms`)} className={styles.primaryLink}>
            {t.cabinets.manager.roomForm.backToRooms}
          </Link>
        }
      />
    );
  }

  if (!room || !defaultValues) {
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
        <h1 className={styles.title}>
          {interpolate(t.cabinets.manager.roomForm.editTitle, { number: room.roomNumber })}
        </h1>
        <p className={styles.subtitle}>{t.cabinets.manager.roomForm.editSubtitle}</p>
      </div>

      <RoomForm
        defaultValues={defaultValues}
        submitLabel={t.cabinets.manager.roomForm.actions.saveSubmit}
        onSubmitValues={handleSave}
        onCancel={() => navigate(buildPath(`hotels/${hotelId}/rooms`))}
        errorMessage={errorMessage}
      />
    </div>
  );
}
