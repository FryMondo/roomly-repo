import {
  ArrowLeft,
  CalendarClock,
  Check,
  ImageOff,
  Scale,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { FallbackImage } from '@/components/media/FallbackImage';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { MAX_COMPARED_ROOMS, useRoomComparison } from '@/context/RoomComparisonContext';
import { interpolate } from '@/i18n';
import { getServices } from '@/services';
import { ROOM_AMENITY_KEYS, type Hotel, type Room } from '@/types';
import { formatPricePerNight, formatRoomTitle } from '@/utils/formatters';
import { formatBookedPeriodUk, getActiveOrUpcomingPeriods } from '@/utils/stayDates';
import styles from './RoomsComparisonPage.module.css';

function parseQueryRoomIds(raw: string | null): string[] {
  if (!raw) return [];
  const unique: string[] = [];
  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed || unique.includes(trimmed)) continue;
    unique.push(trimmed);
    if (unique.length >= MAX_COMPARED_ROOMS) break;
  }
  return unique;
}

export function RoomsComparisonPage() {
  const { hotelId = '' } = useParams<{ hotelId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings } = useDevSettings();
  const { locale, t } = useLocale();
  const { maxRooms, getSelectedRoomIds, removeRoom, clearHotel } = useRoomComparison();
  const tableCaptionId = useId();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const idsParamRaw = searchParams.get('ids');
  const hasQueryIds = idsParamRaw !== null && idsParamRaw.trim().length > 0;
  const queryRoomIds = useMemo(() => parseQueryRoomIds(idsParamRaw), [idsParamRaw]);
  const contextRoomIds = getSelectedRoomIds(hotelId);

  const activeRoomIds = hasQueryIds ? queryRoomIds : contextRoomIds;

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setNotFound(false);
    setErrorMessage(null);

    Promise.all([
      getServices().hotels.getById(hotelId),
      getServices().rooms.listByHotel(hotelId),
    ])
      .then(([hotelData, roomsData]) => {
        if (!cancelled) {
          setHotel(hotelData);
          setRooms(roomsData);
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
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hotelId, settings.dataSource, settings.delayMs, settings.scenario, reloadKey]);

  const comparedRooms = useMemo(() => {
    if (activeRoomIds.length === 0 || rooms.length === 0) return [];
    const byId = new Map(rooms.map((room) => [room.id, room]));
    return activeRoomIds
      .map((id) => byId.get(id))
      .filter((room): room is Room => room !== undefined && room.hotelId === hotelId);
  }, [activeRoomIds, rooms, hotelId]);

  const { lowestPrice, showLowestPriceHighlight, highestCapacity, showHighestCapacityHighlight } =
    useMemo(() => {
      if (comparedRooms.length < 2) {
        return {
          lowestPrice: null as number | null,
          showLowestPriceHighlight: false,
          highestCapacity: null as number | null,
          showHighestCapacityHighlight: false,
        };
      }
      const prices = comparedRooms.map((room) => room.pricePerNight);
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);

      const capacities = comparedRooms.map((room) => room.capacity);
      const minCap = Math.min(...capacities);
      const maxCap = Math.max(...capacities);

      return {
        lowestPrice: minPrice,
        showLowestPriceHighlight: minPrice < maxPrice,
        highestCapacity: maxCap,
        showHighestCapacityHighlight: maxCap > minCap,
      };
    }, [comparedRooms]);

  const handleRemoveRoom = (roomId: string) => {
    removeRoom(hotelId, roomId);
    if (hasQueryIds) {
      const nextIds = queryRoomIds.filter((id) => id !== roomId);
      const nextParams = new URLSearchParams(searchParams);
      if (nextIds.length > 0) {
        nextParams.set('ids', nextIds.join(','));
      } else {
        nextParams.delete('ids');
      }
      setSearchParams(nextParams, { replace: true });
    }
  };

  const handleClearAll = () => {
    clearHotel(hotelId);
    if (searchParams.has('ids')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('ids');
      setSearchParams(nextParams, { replace: true });
    }
  };

  if (isLoading) {
    return <LoadingState />;
  }

  if (notFound) {
    return (
      <EmptyState
        title={t.hotel.notFoundTitle}
        description={t.hotel.notFoundDescription}
        action={
          <Link to="/hotels" className={styles.primaryActionLink}>
            {t.common.actions.backToCatalog}
          </Link>
        }
      />
    );
  }

  if (errorMessage || !hotel) {
    return (
      <ErrorState
        message={errorMessage ?? t.errors.http.unknown}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  const roomsUrl = `/hotels/${hotel.id}/rooms`;

  if (comparedRooms.length < 2) {
    return (
      <div className={styles.page}>
        <div className={styles.topNav}>
          <Link to={roomsUrl} className={styles.backLink}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{t.rooms.comparison.backToRooms}</span>
          </Link>
        </div>

        <EmptyState
          title={t.rooms.comparison.emptyTitle}
          description={
            comparedRooms.length === 1
              ? t.rooms.comparison.emptyOneSelectedDescription
              : interpolate(t.rooms.comparison.emptyDescription, { max: maxRooms })
          }
          action={
            <Link to={roomsUrl} className={styles.primaryActionLink}>
              {t.rooms.comparison.backToRooms}
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.topNav}>
        <Link to={roomsUrl} className={styles.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{t.rooms.comparison.backToRooms}</span>
        </Link>
      </div>

      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{hotel.name}</p>
          <h1 className={styles.title}>
            <Scale size={24} className={styles.titleIcon} aria-hidden="true" />
            <span>{t.rooms.comparison.title}</span>
          </h1>
          <p className={styles.subtitle}>
            {interpolate(t.rooms.comparison.subtitle, { hotelName: hotel.name })}
          </p>
        </div>

        <div className={styles.headerActions}>
          <Link to={roomsUrl} className={styles.secondaryActionLink}>
            {t.rooms.comparison.addMoreRooms}
          </Link>
          <Button variant="ghost" size="sm" onClick={handleClearAll}>
            {t.rooms.comparison.clearAll}
          </Button>
        </div>
      </header>

      <div
        className={styles.tableWrapper}
        tabIndex={0}
        role="region"
        aria-labelledby={tableCaptionId}
      >
        <table
          className={`${styles.table} ${comparedRooms.length === 3 ? styles.tableThreeCols : styles.tableTwoCols}`}
        >
          <caption id={tableCaptionId} className="sr-only">
            {interpolate(t.rooms.comparison.tableCaption, { hotelName: hotel.name })}
          </caption>

          <thead>
            <tr>
              <th scope="col" className={`${styles.stickyCol} ${styles.cornerHeader}`}>
                {t.rooms.comparison.rowCharacteristic}
              </th>
              {comparedRooms.map((room) => {
                const cover = room.images[0];
                const roomTitle = formatRoomTitle(room.roomType, room.roomNumber, locale);
                return (
                  <th key={room.id} scope="col" className={styles.roomHeaderCell}>
                    <div className={styles.roomHeaderCard}>
                      <div className={styles.photoBox}>
                        {cover ? (
                          <FallbackImage
                            src={cover.url}
                            alt={cover.alt}
                            fallbackTitle={roomTitle}
                            fallbackSubtitle={hotel.name}
                            className={styles.photo}
                          />
                        ) : (
                          <div className={styles.photoPlaceholder}>
                            <ImageOff size={22} aria-hidden="true" />
                            <span>{t.rooms.noPhoto}</span>
                          </div>
                        )}
                      </div>

                      <div className={styles.roomHeaderMeta}>
                        <span className={styles.roomHeaderTitle}>{roomTitle}</span>
                        <button
                          type="button"
                          className={styles.removeButton}
                          onClick={() => handleRemoveRoom(room.id)}
                          aria-label={interpolate(t.rooms.comparison.removeRoomAria, {
                            roomTitle,
                          })}
                        >
                          <X size={14} aria-hidden="true" />
                          <span>{t.rooms.comparison.removeFromComparison}</span>
                        </button>
                      </div>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            <tr>
              <th scope="row" className={styles.stickyCol}>
                {t.rooms.comparison.rowType}
              </th>
              {comparedRooms.map((room) => (
                <td key={room.id} className={styles.valueCell}>
                  <span className={styles.strongValue}>{room.roomType}</span>
                </td>
              ))}
            </tr>

            <tr>
              <th scope="row" className={styles.stickyCol}>
                {t.rooms.comparison.rowNumber}
              </th>
              {comparedRooms.map((room) => (
                <td key={room.id} className={styles.valueCell}>
                  <span className={styles.tabularValue}>
                    {locale === 'en' ? `#${room.roomNumber}` : `№${room.roomNumber}`}
                  </span>
                </td>
              ))}
            </tr>

            <tr>
              <th scope="row" className={styles.stickyCol}>
                {t.rooms.comparison.rowPrice}
              </th>
              {comparedRooms.map((room) => {
                const isLowestPrice =
                  showLowestPriceHighlight && lowestPrice !== null && room.pricePerNight === lowestPrice;
                return (
                  <td
                    key={room.id}
                    className={`${styles.valueCell} ${isLowestPrice ? styles.highlightSuccessCell : ''}`}
                  >
                    <div className={styles.highlightStack}>
                      <span className={styles.priceValue}>
                        {formatPricePerNight(room.pricePerNight, locale)}
                      </span>
                      {isLowestPrice ? (
                        <Badge tone="success">{t.rooms.comparison.bestPriceBadge}</Badge>
                      ) : null}
                    </div>
                  </td>
                );
              })}
            </tr>

            <tr>
              <th scope="row" className={styles.stickyCol}>
                {t.rooms.comparison.rowCapacity}
              </th>
              {comparedRooms.map((room) => {
                const isHighestCap =
                  showHighestCapacityHighlight &&
                  highestCapacity !== null &&
                  room.capacity === highestCapacity;
                return (
                  <td
                    key={room.id}
                    className={`${styles.valueCell} ${isHighestCap ? styles.highlightBrandCell : ''}`}
                  >
                    <div className={styles.highlightStack}>
                      <span className={styles.strongValue}>
                        {interpolate(t.rooms.capacityLabel, { count: room.capacity })}
                      </span>
                      {isHighestCap ? (
                        <Badge tone="brand">{t.rooms.comparison.largestCapacityBadge}</Badge>
                      ) : null}
                    </div>
                  </td>
                );
              })}
            </tr>

            <tr>
              <th scope="row" className={styles.stickyCol}>
                {t.rooms.comparison.rowArea}
              </th>
              {comparedRooms.map((room) => (
                <td key={room.id} className={styles.valueCell}>
                  <span className={styles.tabularValue}>
                    {room.areaSqm
                      ? interpolate(t.rooms.areaLabel, { area: room.areaSqm })
                      : t.rooms.comparison.notSpecified}
                  </span>
                </td>
              ))}
            </tr>

            <tr>
              <th scope="row" className={styles.stickyCol}>
                {t.rooms.comparison.rowStatus}
              </th>
              {comparedRooms.map((room) => {
                const isMaintenance = room.operationalStatus === 'maintenance';
                return (
                  <td key={room.id} className={styles.valueCell}>
                    {isMaintenance ? (
                      <Badge tone="warning">
                        <Wrench size={13} aria-hidden="true" />
                        {t.rooms.comparison.statusMaintenance}
                      </Badge>
                    ) : (
                      <Badge tone="success">{t.rooms.comparison.statusActive}</Badge>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr>
              <th scope="row" className={styles.stickyCol}>
                {t.rooms.comparison.rowBookedPeriods}
              </th>
              {comparedRooms.map((room) => {
                const periods = getActiveOrUpcomingPeriods(room.bookedPeriods);
                return (
                  <td key={room.id} className={styles.valueCell}>
                    {periods.length > 0 ? (
                      <ul className={styles.bookedList}>
                        {periods.map((period) => (
                          <li
                            key={`${period.checkIn}_${period.checkOut}`}
                            className={styles.bookedPill}
                          >
                            <CalendarClock size={13} aria-hidden="true" />
                            <span>{formatBookedPeriodUk(period)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className={styles.mutedValue}>
                        {t.rooms.comparison.noBookedPeriods}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr className={styles.sectionDividerRow}>
              <th scope="colgroup" colSpan={comparedRooms.length + 1} className={styles.sectionDividerCell}>
                {t.rooms.comparison.rowAmenitiesSection}
              </th>
            </tr>

            {ROOM_AMENITY_KEYS.map((amenityKey) => (
              <tr key={amenityKey}>
                <th scope="row" className={styles.stickyCol}>
                  {t.rooms.amenities[amenityKey]}
                </th>
                {comparedRooms.map((room) => {
                  const hasAmenity = Boolean(room.amenities[amenityKey]);
                  return (
                    <td key={room.id} className={styles.amenityCell}>
                      {hasAmenity ? (
                        <span className={styles.amenityYes}>
                          <Check size={17} aria-hidden="true" />
                          <span className="sr-only">{t.rooms.comparison.amenityIncludedAria}</span>
                        </span>
                      ) : (
                        <span className={styles.amenityNo}>
                          <span aria-hidden="true">—</span>
                          <span className="sr-only">{t.rooms.comparison.amenityAbsentAria}</span>
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}

            <tr className={styles.actionRow}>
              <th scope="row" className={`${styles.stickyCol} ${styles.actionRowHeader}`}>
                {t.rooms.comparison.rowAction}
              </th>
              {comparedRooms.map((room) => {
                const isMaintenance = room.operationalStatus === 'maintenance';
                return (
                  <td key={room.id} className={styles.actionCell}>
                    {isMaintenance ? (
                      <Button variant="secondary" fullWidth disabled>
                        {t.rooms.modal.unavailableButton}
                      </Button>
                    ) : (
                      <Link
                        to={`/hotels/${hotel.id}/rooms/${room.id}/book`}
                        className={styles.bookLink}
                      >
                        {t.rooms.modal.bookButton}
                      </Link>
                    )}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
