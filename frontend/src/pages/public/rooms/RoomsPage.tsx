import { ArrowLeft, CalendarClock, ImageOff, Users, Wrench } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { RoomDetailsModal } from '@/components/rooms/RoomDetailsModal';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Pagination } from '@/components/ui/Pagination';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { getServices } from '@/services';
import type { Hotel, Room } from '@/types';
import { formatPricePerNight, formatRoomTitle } from '@/utils/formatters';
import { formatBookedPeriodUk, getActiveOrUpcomingPeriods } from '@/utils/stayDates';
import styles from './RoomsPage.module.css';

const ROOMS_PAGE_SIZE = 6;

export function RoomsPage() {
  const { hotelId = '' } = useParams<{ hotelId: string }>();
  const { settings } = useDevSettings();
  const { locale, t } = useLocale();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [page, setPage] = useState(1);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setPage(1);
  }, [hotelId]);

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

  const totalPages = Math.max(1, Math.ceil(rooms.length / ROOMS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const paginatedRooms = useMemo(() => {
    const start = (safePage - 1) * ROOMS_PAGE_SIZE;
    return rooms.slice(start, start + ROOMS_PAGE_SIZE);
  }, [rooms, safePage]);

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

  return (
    <div className={styles.page}>
      <div className={styles.topNav}>
        <Link to={`/hotels/${hotel.id}`} className={styles.backLink}>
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
        <p className={styles.count}>
          {interpolate(t.rooms.countLabel, { count: rooms.length })}
        </p>
      </header>

      {rooms.length === 0 ? (
        <EmptyState
          title={t.rooms.emptyTitle}
          description={t.rooms.emptyDescription}
          action={
            <Link to={`/hotels/${hotel.id}`} className={styles.backButton}>
              {t.rooms.backToHotel}
            </Link>
          }
        />
      ) : (
        <>
          <div className={styles.list}>
            {paginatedRooms.map((room) => {
              const cover = room.images[0];
              const activeBookedPeriods = getActiveOrUpcomingPeriods(room.bookedPeriods);
              const isMaintenance = room.operationalStatus === 'maintenance';

              return (
                <article key={room.id} className={styles.card}>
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
                        <img
                          src={cover.url}
                          alt={cover.alt}
                          className={styles.image}
                          loading="lazy"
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
                        <h2 className={styles.roomTitle}>
                          {formatRoomTitle(room.roomType, room.roomNumber, locale)}
                        </h2>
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
                    <Button
                      variant="primary"
                      onClick={() => setSelectedRoom(room)}
                    >
                      {t.common.actions.details}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination
            page={safePage}
            totalPages={totalPages}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </>
      )}

      <RoomDetailsModal
        hotelId={hotel.id}
        hotelName={hotel.name}
        room={selectedRoom}
        onClose={() => setSelectedRoom(null)}
      />
    </div>
  );
}
