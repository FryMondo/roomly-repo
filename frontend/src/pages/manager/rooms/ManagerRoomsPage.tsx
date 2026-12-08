import { ArrowLeft, Pencil, Plus, Wrench } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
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
import { getServices } from '@/services';
import {
  KNOWN_ROOM_TYPES,
  type ManagerHotelDetails,
  type Room,
  type RoomOperationalStatus,
} from '@/types';
import { formatPricePerNight, formatRoomTitle } from '@/utils/formatters';
import { formatBookedPeriodUk, getActiveOrUpcomingPeriods } from '@/utils/stayDates';
import { useManagerCabinetContext } from '../useManagerCabinetContext';
import styles from '../ManagerPages.module.css';

export function ManagerRoomsPage() {
  const { hotelId = '' } = useParams<{ hotelId: string }>();
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { locale, t } = useLocale();
  const { effectiveManagerId, buildPath } = useManagerCabinetContext();

  const [hotelDetails, setHotelDetails] = useState<ManagerHotelDetails | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | RoomOperationalStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isForbidden, setIsForbidden] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busyRoomId, setBusyRoomId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setNotFound(false);
    setIsForbidden(false);
    setErrorMessage(null);

    Promise.all([
      getServices().manager.getManagerHotel(effectiveManagerId, hotelId),
      getServices().manager.listManagerRooms(effectiveManagerId, hotelId),
    ])
      .then(([hotelRes, roomsRes]) => {
        if (!cancelled) {
          setHotelDetails(hotelRes);
          setRooms(roomsRes);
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
    user?.id,
    settings.dataSource,
    settings.delayMs,
    settings.scenario,
    reloadKey,
  ]);

  const filteredRooms = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return rooms.filter((room) => {
      if (typeFilter !== 'all' && room.roomType !== typeFilter) return false;
      if (statusFilter !== 'all' && room.operationalStatus !== statusFilter) return false;
      if (
        needle &&
        !`${room.roomNumber} ${room.roomType}`.toLowerCase().includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [rooms, typeFilter, statusFilter, searchQuery]);

  const handleToggleStatus = async (room: Room) => {
    setBusyRoomId(room.id);
    setStatusNotice(null);
    setErrorMessage(null);
    try {
      const updated = await getServices().manager.toggleRoomMaintenance(
        effectiveManagerId,
        hotelId,
        room.id,
      );
      setRooms((prev) => prev.map((item) => (item.id === room.id ? updated : item)));
      setStatusNotice(
        interpolate(t.cabinets.manager.rooms.statusUpdatedNotice, {
          number: updated.roomNumber,
        }),
      );
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
    } finally {
      setBusyRoomId(null);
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

  if (errorMessage && !hotelDetails) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  const mr = t.cabinets.manager.rooms;

  return (
    <div className={styles.panel}>
      <Link to={buildPath(`hotels/${hotelId}`)} className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden="true" />
        <span>{mr.backToHotel}</span>
      </Link>

      <div className={styles.headerRow}>
        <div>
          <h1 className={styles.title}>
            {interpolate(mr.titleForHotel, { name: hotelDetails?.hotel.name ?? '' })}
          </h1>
          <p className={styles.subtitle}>{mr.subtitle}</p>
        </div>

        <Link to={buildPath(`hotels/${hotelId}/rooms/new`)} className={styles.primaryLink}>
          <Plus size={15} aria-hidden="true" />
          <span>{mr.createRoom}</span>
        </Link>
      </div>

      {statusNotice ? (
        <div className={styles.successBanner} role="status">
          {statusNotice}
        </div>
      ) : null}

      {errorMessage ? (
        <div className={styles.dangerBanner} role="alert">
          {errorMessage}
        </div>
      ) : null}

      {rooms.length > 0 ? (
        <search className={styles.filterBar}>
          <label className={styles.filterField}>
            <span>{mr.filters.typeLabel}</span>
            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              className={styles.select}
            >
              <option value="all">{mr.filters.allTypes}</option>
              {KNOWN_ROOM_TYPES.map((roomType) => (
                <option key={roomType} value={roomType}>
                  {roomType}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.filterField}>
            <span>{mr.filters.statusLabel}</span>
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as 'all' | RoomOperationalStatus)
              }
              className={styles.select}
            >
              <option value="all">{mr.filters.allStatuses}</option>
              <option value="active">{t.cabinets.manager.roomStatuses.active}</option>
              <option value="maintenance">{t.cabinets.manager.roomStatuses.maintenance}</option>
            </select>
          </label>

          <label className={styles.filterField}>
            <span>{mr.filters.searchLabel}</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={mr.filters.searchPlaceholder}
              className={styles.input}
            />
          </label>
        </search>
      ) : null}

      {rooms.length === 0 ? (
        <EmptyState
          title={mr.emptyTitle}
          description={mr.emptyDescription}
          action={
            <Link to={buildPath(`hotels/${hotelId}/rooms/new`)} className={styles.primaryLink}>
              {mr.createRoom}
            </Link>
          }
        />
      ) : filteredRooms.length === 0 ? (
        <EmptyState
          title={mr.emptyFilteredTitle}
          description={mr.emptyFilteredDescription}
        />
      ) : (
        <div className={styles.list}>
          {filteredRooms.map((room) => {
            const isMaintenance = room.operationalStatus === 'maintenance';
            const upcomingPeriods = getActiveOrUpcomingPeriods(room.bookedPeriods);
            const cover = room.images[0]?.url;

            return (
              <article
                key={room.id}
                className={`${styles.roomCard} ${isMaintenance ? styles.roomCardMaintenance : ''}`}
              >
                <div className={styles.hotelThumbWrap}>
                  <FallbackImage
                    src={cover}
                    alt={formatRoomTitle(room.roomType, room.roomNumber, locale)}
                    fallbackTitle={`№${room.roomNumber}`}
                    fallbackSubtitle={room.roomType}
                    className={styles.hotelThumb}
                  />
                </div>

                <div className={styles.hotelCardBody}>
                  <div>
                    <div className={styles.cardTitleRow}>
                      <h2 className={styles.cardTitle}>
                        {formatRoomTitle(room.roomType, room.roomNumber, locale)}
                      </h2>
                      <Badge tone={isMaintenance ? 'warning' : 'success'}>
                        {t.cabinets.manager.roomStatuses[room.operationalStatus]}
                      </Badge>
                    </div>
                    <p className={styles.cardMeta}>
                      {formatPricePerNight(room.pricePerNight, locale)} ·{' '}
                      {interpolate(t.rooms.capacityLabel, { count: room.capacity })}
                      {room.areaSqm
                        ? ` · ${interpolate(t.rooms.areaLabel, { area: room.areaSqm })}`
                        : ''}
                    </p>

                    <div style={{ marginTop: '0.4rem' }}>
                      <span className={styles.cellSub}>
                        <strong>{mr.bookedPeriodsLabel}</strong>{' '}
                        {upcomingPeriods.length === 0 ? mr.noBookedPeriods : ''}
                      </span>
                      {upcomingPeriods.length > 0 ? (
                        <ul className={styles.bookedPeriodsList}>
                          {upcomingPeriods.map((period) => (
                            <li
                              key={`${period.checkIn}_${period.checkOut}`}
                              className={styles.bookedPeriodChip}
                            >
                              {formatBookedPeriodUk(period)}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </div>

                  <div className={styles.cardActions}>
                    <Link
                      to={buildPath(`hotels/${hotelId}/rooms/${room.id}/edit`)}
                      className={styles.secondaryLink}
                    >
                      <Pencil size={14} aria-hidden="true" />
                      <span>{mr.actions.edit}</span>
                    </Link>

                    <Button
                      size="sm"
                      variant={isMaintenance ? 'primary' : 'secondary'}
                      disabled={busyRoomId === room.id}
                      onClick={() => void handleToggleStatus(room)}
                    >
                      <Wrench size={14} aria-hidden="true" />
                      <span>
                        {isMaintenance ? mr.actions.toActive : mr.actions.toMaintenance}
                      </span>
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
