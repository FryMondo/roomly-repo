import {
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Maximize2,
  Scale,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FallbackImage } from '@/components/media/FallbackImage';
import { useNativeDialog } from '@/components/media/useNativeDialog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useLocale } from '@/context/LocaleContext';
import { useRoomComparison } from '@/context/RoomComparisonContext';
import { interpolate } from '@/i18n';
import type { Room, RoomAmenityKey } from '@/types';
import { formatPricePerNight, formatRoomTitle } from '@/utils/formatters';
import { formatBookedPeriodUk, getActiveOrUpcomingPeriods } from '@/utils/stayDates';
import styles from './RoomDetailsModal.module.css';

interface RoomDetailsModalProps {
  hotelId: string;
  hotelName: string;
  room: Room | null;
  onClose: () => void;
}

export function RoomDetailsModal({
  hotelId,
  hotelName,
  room,
  onClose,
}: RoomDetailsModalProps) {
  const { locale, t } = useLocale();
  const { maxRooms, isRoomSelected, isLimitReached, toggleRoom } = useRoomComparison();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [slideIndex, setSlideIndex] = useState(0);

  const isOpen = room !== null;

  useEffect(() => {
    setSlideIndex(0);
  }, [room?.id]);

  useNativeDialog(dialogRef, isOpen, onClose);

  const images = room?.images ?? [];

  useEffect(() => {
    if (!isOpen || images.length < 2) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setSlideIndex((prev) => (prev - 1 + images.length) % images.length);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setSlideIndex((prev) => (prev + 1) % images.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, images.length]);

  const activeBookedPeriods = room ? getActiveOrUpcomingPeriods(room.bookedPeriods) : [];
  const enabledAmenities = room
    ? (Object.entries(room.amenities) as [RoomAmenityKey, boolean][])
        .filter(([, enabled]) => enabled)
        .map(([key]) => key)
    : [];

  const currentImage = images[slideIndex];
  const isMaintenance = room?.operationalStatus === 'maintenance';
  const isCompared = room ? isRoomSelected(hotelId, room.id) : false;
  const compareLimitReached = room ? !isCompared && isLimitReached(hotelId) : false;
  const compareLimitTooltip = interpolate(t.rooms.comparison.limitTooltip, { max: maxRooms });

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {room ? (
        <div className={styles.container}>
          <header className={styles.header}>
            <div>
              <p className={styles.eyebrow}>{hotelName}</p>
              <h1 id={titleId} className={styles.title}>
                {formatRoomTitle(room.roomType, room.roomNumber, locale)}
              </h1>
            </div>
            <button
              type="button"
              className={styles.closeButton}
              onClick={onClose}
              aria-label={t.common.actions.close}
              autoFocus
            >
              <X size={20} aria-hidden="true" />
            </button>
          </header>

          <div className={styles.body}>
            <section
              className={styles.carousel}
              aria-label={t.rooms.modal.carouselAria}
            >
              {images.length === 0 ? (
                <div className={styles.placeholder}>
                  <ImageOff size={32} aria-hidden="true" />
                  <span>{t.rooms.noPhoto}</span>
                </div>
              ) : (
                <>
                  {currentImage ? (
                    <FallbackImage
                      src={currentImage.url}
                      alt={currentImage.alt}
                      fallbackTitle={formatRoomTitle(room.roomType, room.roomNumber, locale)}
                      fallbackSubtitle={hotelName}
                      className={styles.carouselImage}
                    />
                  ) : null}
                  {images.length > 1 ? (
                    <>
                      <button
                        type="button"
                        className={`${styles.carouselArrow} ${styles.prevArrow}`}
                        onClick={() =>
                          setSlideIndex(
                            (prev) => (prev - 1 + images.length) % images.length,
                          )
                        }
                        aria-label={t.common.actions.prevPhoto}
                      >
                        <ChevronLeft size={20} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={`${styles.carouselArrow} ${styles.nextArrow}`}
                        onClick={() =>
                          setSlideIndex((prev) => (prev + 1) % images.length)
                        }
                        aria-label={t.common.actions.nextPhoto}
                      >
                        <ChevronRight size={20} aria-hidden="true" />
                      </button>
                      <span className={styles.carouselCounter} aria-live="polite">
                        {interpolate(t.hotel.gallery.counter, {
                          current: slideIndex + 1,
                          total: images.length,
                        })}
                      </span>
                    </>
                  ) : null}
                </>
              )}
            </section>

            <div className={styles.metaRow}>
              <span className={styles.price}>
                {formatPricePerNight(room.pricePerNight, locale)}
              </span>
              <div className={styles.badges}>
                <Badge tone="neutral">
                  <Users size={14} aria-hidden="true" />
                  {interpolate(t.rooms.capacityLabel, { count: room.capacity })}
                </Badge>
                {room.areaSqm ? (
                  <Badge tone="neutral">
                    <Maximize2 size={14} aria-hidden="true" />
                    {interpolate(t.rooms.areaLabel, { area: room.areaSqm })}
                  </Badge>
                ) : null}
                {isMaintenance ? (
                  <Badge tone="warning">
                    <Wrench size={14} aria-hidden="true" />
                    {t.rooms.maintenanceBadge}
                  </Badge>
                ) : null}
              </div>
            </div>

            {isMaintenance ? (
              <div className={styles.maintenanceBanner} role="status">
                {t.rooms.maintenanceNotice}
              </div>
            ) : null}

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                {t.rooms.modal.characteristicsTitle}
              </h2>
              <dl className={styles.specsGrid}>
                <div className={styles.specItem}>
                  <dt>{t.rooms.modal.typeLabel}</dt>
                  <dd>{room.roomType}</dd>
                </div>
                <div className={styles.specItem}>
                  <dt>{t.rooms.modal.numberLabel}</dt>
                  <dd>№{room.roomNumber}</dd>
                </div>
                <div className={styles.specItem}>
                  <dt>{t.rooms.modal.capacityFieldLabel}</dt>
                  <dd>{interpolate(t.rooms.capacityLabel, { count: room.capacity })}</dd>
                </div>
                {room.areaSqm ? (
                  <div className={styles.specItem}>
                    <dt>{t.rooms.modal.areaFieldLabel}</dt>
                    <dd>{interpolate(t.rooms.areaLabel, { area: room.areaSqm })}</dd>
                  </div>
                ) : null}
              </dl>
            </section>

            {room.description ? (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  {t.rooms.modal.descriptionTitle}
                </h2>
                <p className={styles.description}>{room.description}</p>
              </section>
            ) : null}

            {enabledAmenities.length > 0 ? (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  {t.rooms.modal.amenitiesTitle}
                </h2>
                <ul className={styles.amenitiesList}>
                  {enabledAmenities.map((key) => (
                    <li key={key} className={styles.amenityItem}>
                      <Check size={16} className={styles.amenityIcon} aria-hidden="true" />
                      <span>{t.rooms.amenities[key]}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {activeBookedPeriods.length > 0 ? (
              <section className={styles.bookedBox}>
                <div className={styles.bookedHeader}>
                  <CalendarClock size={18} aria-hidden="true" />
                  <h2 className={styles.sectionTitle}>
                    {t.rooms.modal.bookedPeriodsTitle}
                  </h2>
                </div>
                <p className={styles.bookedLead}>
                  <strong>{t.rooms.bookedOnLabel}</strong>{' '}
                  {activeBookedPeriods.map(formatBookedPeriodUk).join(', ')}
                </p>
                <p className={styles.bookedHint}>{t.rooms.modal.bookedPeriodsHint}</p>
              </section>
            ) : null}
          </div>

          <footer className={styles.footer}>
            <button
              type="button"
              className={`${styles.compareToggle} ${isCompared ? styles.compareToggleActive : ''}`}
              aria-pressed={isCompared}
              disabled={compareLimitReached}
              title={compareLimitReached ? compareLimitTooltip : undefined}
              aria-label={compareLimitReached ? compareLimitTooltip : undefined}
              onClick={() => toggleRoom(hotelId, room.id)}
            >
              <Scale size={16} aria-hidden="true" />
              <span>
                {isCompared
                  ? t.rooms.comparison.inComparisonButton
                  : compareLimitReached
                    ? interpolate(t.rooms.comparison.limitReachedButton, { max: maxRooms })
                    : t.rooms.comparison.compareButton}
              </span>
            </button>

            <div className={styles.footerRight}>
              <Button variant="secondary" onClick={onClose}>
                {t.common.actions.close}
              </Button>
              {isMaintenance ? (
                <Button variant="primary" disabled>
                  {t.rooms.modal.unavailableButton}
                </Button>
              ) : (
                <Link
                  to={`/hotels/${hotelId}/rooms/${room.id}/book`}
                  className={styles.bookLink}
                >
                  {t.rooms.modal.bookButton}
                </Link>
              )}
            </div>
          </footer>
        </div>
      ) : null}
    </dialog>
  );
}
