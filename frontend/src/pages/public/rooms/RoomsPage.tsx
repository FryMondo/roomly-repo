import {
  ArrowLeft,
  CalendarClock,
  ImageOff,
  Scale,
  SlidersHorizontal,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { RoomFiltersPanel } from '@/components/filters/RoomFiltersPanel';
import { FallbackImage } from '@/components/media/FallbackImage';
import { RoomDetailsModal } from '@/components/rooms/RoomDetailsModal';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Pagination } from '@/components/ui/Pagination';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { useRoomComparison } from '@/context/RoomComparisonContext';
import { interpolate } from '@/i18n';
import { getServices } from '@/services';
import type { Hotel, Room, RoomFilterParams } from '@/types';
import { hasActiveRoomFilters, roomMatchesCatalogFilters } from '@/utils/catalogFilter';
import { formatPricePerNight, formatRoomTitle } from '@/utils/formatters';
import { formatBookedPeriodUk, getActiveOrUpcomingPeriods } from '@/utils/stayDates';
import {
  buildRoomFilterQueryString,
  buildRoomFilterSearchParams,
  hasAnyFilterInput,
  parseRoomFilterSearchParams,
} from '@/utils/validation';
import styles from './RoomsPage.module.css';

const ROOMS_PAGE_SIZE = 6;

export function RoomsPage() {
  const { hotelId = '' } = useParams<{ hotelId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings } = useDevSettings();
  const { locale, t } = useLocale();
  const {
    maxRooms,
    getSelectedRoomIds,
    isRoomSelected,
    isLimitReached,
    toggleRoom,
    removeRoom,
    clearHotel,
  } = useRoomComparison();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const filterParams = useMemo(
    () => parseRoomFilterSearchParams(searchParams),
    [searchParams],
  );
  const page = useMemo(() => {
    const raw = Number(searchParams.get('page'));
    return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1;
  }, [searchParams]);

  const filterQueryString = useMemo(
    () => buildRoomFilterQueryString(filterParams),
    [filterParams],
  );
  const hasFilterInputs = hasAnyFilterInput(filterParams);
  const filtersApplied = hasActiveRoomFilters(filterParams);

  const updateFilterParams = useCallback(
    (patch: Partial<RoomFilterParams>, options?: { replace?: boolean }) => {
      const merged: RoomFilterParams = {
        ...filterParams,
        ...patch,
      };
      setSearchParams(buildRoomFilterSearchParams(merged, 1), options);
    },
    [filterParams, setSearchParams],
  );

  const handleResetFilters = useCallback(() => {
    setSearchParams(new URLSearchParams());
  }, [setSearchParams]);

  const handlePageChange = useCallback(
    (nextPage: number) => {
      setSearchParams(buildRoomFilterSearchParams(filterParams, nextPage));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [filterParams, setSearchParams],
  );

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

  const filteredRooms = useMemo(
    () =>
      filtersApplied
        ? rooms.filter((room) => roomMatchesCatalogFilters(room, filterParams))
        : rooms,
    [rooms, filtersApplied, filterParams],
  );

  const totalPages = Math.max(1, Math.ceil(filteredRooms.length / ROOMS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const paginatedRooms = useMemo(() => {
    const start = (safePage - 1) * ROOMS_PAGE_SIZE;
    return filteredRooms.slice(start, start + ROOMS_PAGE_SIZE);
  }, [filteredRooms, safePage]);

  const selectedRoomIds = getSelectedRoomIds(hotelId);
  const comparedRooms = useMemo(() => {
    if (selectedRoomIds.length === 0 || rooms.length === 0) return [];
    const byId = new Map(rooms.map((room) => [room.id, room]));
    return selectedRoomIds
      .map((id) => byId.get(id))
      .filter((room): room is Room => room !== undefined);
  }, [selectedRoomIds, rooms]);

  const limitReached = isLimitReached(hotelId);
  const compareLimitTooltip = interpolate(t.rooms.comparison.limitTooltip, { max: maxRooms });
  const compareUrl =
    comparedRooms.length >= 2
      ? `/hotels/${hotelId}/rooms/compare?ids=${comparedRooms
          .map((room) => encodeURIComponent(room.id))
          .join(',')}`
      : '';

  if (isLoading) {
    return <LoadingState />;
  }

  if (notFound) {
    return (
      <EmptyState
        title={t.hotel.notFoundTitle}
        description={t.hotel.notFoundDescription}
        action={
          <Link to="/hotels" className={styles.backButton}>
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

  const backToHotelUrl = `/hotels/${hotel.id}${filterQueryString}`;

  return (
    <div
      className={`${styles.page} ${comparedRooms.length > 0 ? styles.pageWithCompareBar : ''}`}
    >
      <div className={styles.topNav}>
        <Link to={backToHotelUrl} className={styles.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{t.rooms.backToHotel}</span>
        </Link>
      </div>

      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>
            {interpolate(t.rooms.title, { hotelName: hotel.name })}
          </h1>
          <p className={styles.subtitle}>{t.rooms.subtitle}</p>
        </div>

        <div className={styles.headerMeta}>
          <p className={styles.count}>
            {filtersApplied
              ? interpolate(t.rooms.countFilteredLabel, {
                  shown: filteredRooms.length,
                  total: rooms.length,
                })
              : interpolate(t.rooms.countLabel, { count: rooms.length })}
          </p>
          <button
            type="button"
            className={styles.mobileFilterTrigger}
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            aria-expanded={mobileFiltersOpen}
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
            <span>{t.catalog.filtersTitle}</span>
            {hasFilterInputs ? (
              <span className={styles.activeFilterDot} aria-hidden="true" />
            ) : null}
          </button>
        </div>
      </header>

      {rooms.length === 0 ? (
        <EmptyState
          title={t.rooms.emptyTitle}
          description={t.rooms.emptyDescription}
          action={
            <Link to={backToHotelUrl} className={styles.backButton}>
              {t.rooms.backToHotel}
            </Link>
          }
        />
      ) : (
        <div className={styles.layout}>
          <RoomFiltersPanel
            filters={filterParams}
            onChange={updateFilterParams}
            onReset={handleResetFilters}
            hasActiveFilters={hasFilterInputs}
            hint={t.rooms.filtersHint}
            mobileOpen={mobileFiltersOpen}
            onMobileClose={() => setMobileFiltersOpen(false)}
            idPrefix="rooms"
          />

          <section className={styles.resultsArea}>
            {filteredRooms.length === 0 ? (
              <EmptyState
                title={t.rooms.emptyFilteredTitle}
                description={t.rooms.emptyFilteredDescription}
                action={
                  <Button variant="secondary" onClick={handleResetFilters}>
                    {t.catalog.resetFilters}
                  </Button>
                }
              />
            ) : (
              <>
                <div className={styles.list}>
                  {paginatedRooms.map((room, index) => {
                    const cover = room.images[0];
                    const activeBookedPeriods = getActiveOrUpcomingPeriods(room.bookedPeriods);
                    const isMaintenance = room.operationalStatus === 'maintenance';
                    const roomTitle = formatRoomTitle(room.roomType, room.roomNumber, locale);
                    const isCompared = isRoomSelected(hotelId, room.id);
                    const isCompareDisabled = !isCompared && limitReached;

                    return (
                      <article
                        key={room.id}
                        className={`${styles.card} ${isCompared ? styles.cardCompared : ''}`}
                      >
                        <div
                          className={styles.cardMainClickArea}
                          onClick={() => setSelectedRoom(room)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              setSelectedRoom(room);
                            }
                          }}
                        >
                          <div className={styles.media}>
                            {cover ? (
                              <FallbackImage
                                src={cover.url}
                                alt={cover.alt}
                                fallbackTitle={roomTitle}
                                fallbackSubtitle={hotel.name}
                                className={styles.image}
                                fetchPriority={index === 0 ? 'high' : undefined}
                                loading={index === 0 ? undefined : 'lazy'}
                              />
                            ) : (
                              <div className={styles.placeholder}>
                                <ImageOff size={24} aria-hidden="true" />
                                <span>{t.rooms.noPhoto}</span>
                              </div>
                            )}
                          </div>

                          <div className={styles.info}>
                            <div className={styles.titleRow}>
                              <h2 className={styles.roomTitle}>{roomTitle}</h2>
                              {isMaintenance ? (
                                <Badge tone="warning">
                                  <Wrench size={13} aria-hidden="true" />
                                  {t.rooms.maintenanceBadge}
                                </Badge>
                              ) : null}
                            </div>

                            <div className={styles.specsRow}>
                              <Badge tone="neutral">
                                <Users size={13} aria-hidden="true" />
                                {interpolate(t.rooms.capacityLabel, { count: room.capacity })}
                              </Badge>
                            </div>

                            {activeBookedPeriods.length > 0 ? (
                              <p className={styles.bookedLine}>
                                <CalendarClock size={15} aria-hidden="true" />
                                <span>
                                  <strong>{t.rooms.bookedOnLabel}</strong>{' '}
                                  {activeBookedPeriods.map(formatBookedPeriodUk).join(', ')}
                                </span>
                              </p>
                            ) : null}
                          </div>
                        </div>

                        <div className={styles.priceCol}>
                          <span className={styles.price}>
                            {formatPricePerNight(room.pricePerNight, locale)}
                          </span>
                          <div className={styles.cardActions}>
                            <Button
                              variant="primary"
                              fullWidth
                              onClick={() => setSelectedRoom(room)}
                            >
                              {t.common.actions.details}
                            </Button>
                            <button
                              type="button"
                              className={`${styles.compareButton} ${isCompared ? styles.compareButtonActive : ''}`}
                              aria-pressed={isCompared}
                              disabled={isCompareDisabled}
                              title={isCompareDisabled ? compareLimitTooltip : undefined}
                              aria-label={isCompareDisabled ? compareLimitTooltip : undefined}
                              onClick={() => toggleRoom(hotelId, room.id)}
                            >
                              <Scale size={15} aria-hidden="true" />
                              <span>
                                {isCompared
                                  ? t.rooms.comparison.inComparisonButton
                                  : isCompareDisabled
                                    ? interpolate(t.rooms.comparison.limitReachedButton, {
                                        max: maxRooms,
                                      })
                                    : t.rooms.comparison.compareButton}
                              </span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <Pagination
                  page={safePage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                />
              </>
            )}
          </section>
        </div>
      )}

      {comparedRooms.length > 0 ? (
        <aside
          className={styles.compareBar}
          role="region"
          aria-label={t.rooms.comparison.barAria}
        >
          <div className={styles.compareBarInfo}>
            <div className={styles.compareBarHeader}>
              <span className={styles.compareBarTitle}>
                <Scale size={16} aria-hidden="true" />
                <span>
                  {interpolate(t.rooms.comparison.barTitle, {
                    count: comparedRooms.length,
                    max: maxRooms,
                  })}
                </span>
              </span>
              {comparedRooms.length < 2 ? (
                <span className={styles.compareBarHint}>
                  {t.rooms.comparison.barHintNeedTwo}
                </span>
              ) : null}
            </div>

            <ul className={styles.compareChips}>
              {comparedRooms.map((room) => {
                const chipTitle = formatRoomTitle(room.roomType, room.roomNumber, locale);
                return (
                  <li key={room.id} className={styles.compareChip}>
                    <span className={styles.compareChipLabel}>{chipTitle}</span>
                    <button
                      type="button"
                      className={styles.compareChipRemove}
                      onClick={() => removeRoom(hotelId, room.id)}
                      aria-label={interpolate(t.rooms.comparison.removeRoomAria, {
                        roomTitle: chipTitle,
                      })}
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className={styles.compareBarActions}>
            <Button variant="ghost" size="sm" onClick={() => clearHotel(hotelId)}>
              {t.rooms.comparison.clearAll}
            </Button>
            {comparedRooms.length >= 2 ? (
              <Link to={compareUrl} className={styles.compareBarCta}>
                <Scale size={15} aria-hidden="true" />
                <span>
                  {interpolate(t.rooms.comparison.compareAction, {
                    count: comparedRooms.length,
                  })}
                </span>
              </Link>
            ) : (
              <button
                type="button"
                className={styles.compareBarCtaDisabled}
                disabled
                title={t.rooms.comparison.barHintNeedTwo}
              >
                <Scale size={15} aria-hidden="true" />
                <span>
                  {interpolate(t.rooms.comparison.compareAction, {
                    count: comparedRooms.length,
                  })}
                </span>
              </button>
            )}
          </div>
        </aside>
      ) : null}

      <RoomDetailsModal
        hotelId={hotel.id}
        hotelName={hotel.name}
        room={selectedRoom}
        onClose={() => setSelectedRoom(null)}
      />
    </div>
  );
}
