import {
  ArrowLeft,
  Check,
  ExternalLink,
  Globe,
  ImageOff,
  Mail,
  MapPin,
  Phone,
  Star,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { FallbackImage } from '@/components/media/FallbackImage';
import { ImageLightbox } from '@/components/media/ImageLightbox';
import { HotelRatingWidget } from '@/components/rating/HotelRatingWidget';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { getServices } from '@/services';
import type { Hotel, HotelAmenityKey, HotelContacts } from '@/types';
import { formatReviewsCount, splitDescriptionParagraphs } from '@/utils/formatters';
import {
  buildRoomFilterQueryString,
  parseRoomFilterSearchParams,
} from '@/utils/validation';
import styles from './HotelDetailsPage.module.css';

export function HotelDetailsPage() {
  const { hotelId = '' } = useParams<{ hotelId: string }>();
  const [searchParams] = useSearchParams();
  const { settings } = useDevSettings();
  const { locale, t } = useLocale();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const carriedFilters = useMemo(
    () => parseRoomFilterSearchParams(searchParams),
    [searchParams],
  );
  const filterQueryString = useMemo(
    () => buildRoomFilterQueryString(carriedFilters),
    [carriedFilters],
  );

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setNotFound(false);
    setErrorMessage(null);

    getServices()
      .hotels.getById(hotelId)
      .then((data) => {
        if (!cancelled) {
          setHotel(data);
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

  if (isLoading) {
    return <LoadingState />;
  }

  if (notFound) {
    return (
      <EmptyState
        title={t.hotel.notFoundTitle}
        description={t.hotel.notFoundDescription}
        action={
          <Link to="/hotels" className={styles.primaryLink}>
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

  const images = hotel.images.slice().sort((a, b) => a.order - b.order);
  const enabledAmenities = (
    Object.entries(hotel.amenities) as [HotelAmenityKey, boolean][]
  )
    .filter(([, enabled]) => enabled)
    .map(([key]) => key);

  const contactEntries = hotel.contacts
    ? (Object.entries(hotel.contacts) as [keyof HotelContacts, string | undefined][]).filter(
        ([, value]) => Boolean(value && value.trim()),
      )
    : [];

  const hasAmenities = enabledAmenities.length > 0;
  const hasContacts = contactEntries.length > 0;
  const paragraphs = splitDescriptionParagraphs(hotel.description, locale);

  const catalogUrl = `/hotels${filterQueryString}`;
  const roomsUrl = `/hotels/${hotel.id}/rooms${filterQueryString}`;

  const googleMapsUrl = hotel.coordinates
    ? `https://www.google.com/maps/search/?api=1&query=${hotel.coordinates.lat},${hotel.coordinates.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hotel.address)}`;

  const osmEmbedUrl = hotel.coordinates
    ? (() => {
        const { lat, lng } = hotel.coordinates;
        const dLng = 0.012;
        const dLat = 0.007;
        const bbox = `${(lng - dLng).toFixed(5)},${(lat - dLat).toFixed(5)},${(lng + dLng).toFixed(5)},${(lat + dLat).toFixed(5)}`;
        return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat},${lng}`;
      })()
    : null;

  const osmFullUrl = hotel.coordinates
    ? `https://www.openstreetmap.org/?mlat=${hotel.coordinates.lat}&mlon=${hotel.coordinates.lng}#map=16/${hotel.coordinates.lat}/${hotel.coordinates.lng}`
    : null;

  const renderGallery = () => {
    if (images.length === 0) {
      return (
        <div className={styles.galleryPlaceholder}>
          <ImageOff size={34} aria-hidden="true" />
          <span>{t.hotel.gallery.noPhotosTitle}</span>
        </div>
      );
    }

    if (images.length === 1) {
      const first = images[0];
      return (
        <div className={styles.gallerySingle}>
          <button
            type="button"
            className={styles.galleryButton}
            onClick={() => setLightboxIndex(0)}
            aria-label={interpolate(t.hotel.gallery.openPhoto, { index: 1, total: 1 })}
          >
            <FallbackImage
              src={first.url}
              alt={first.alt}
              fallbackTitle={hotel.name}
              fallbackSubtitle={hotel.city}
              className={styles.galleryImg}
              fetchPriority="high"
            />
          </button>
        </div>
      );
    }

    if (images.length === 2) {
      return (
        <div className={styles.galleryTwo}>
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              className={styles.galleryButton}
              onClick={() => setLightboxIndex(index)}
              aria-label={interpolate(t.hotel.gallery.openPhoto, {
                index: index + 1,
                total: images.length,
              })}
            >
              <FallbackImage
                src={image.url}
                alt={image.alt}
                fallbackTitle={hotel.name}
                fallbackSubtitle={hotel.city}
                className={styles.galleryImg}
                fetchPriority={index === 0 ? 'high' : undefined}
              />
            </button>
          ))}
        </div>
      );
    }

    const previewImages = images.slice(0, 3);
    const extraCount = images.length - 3;

    return (
      <div className={styles.galleryThreePlus}>
        {previewImages.map((image, index) => (
          <button
            key={image.id}
            type="button"
            className={`${styles.galleryButton} ${index === 0 ? styles.galleryMainCell : ''}`}
            onClick={() => setLightboxIndex(index)}
            aria-label={interpolate(t.hotel.gallery.openPhoto, {
              index: index + 1,
              total: images.length,
            })}
          >
            <FallbackImage
              src={image.url}
              alt={image.alt}
              fallbackTitle={hotel.name}
              fallbackSubtitle={hotel.city}
              className={styles.galleryImg}
              fetchPriority={index === 0 ? 'high' : undefined}
            />
            {index === 2 && extraCount > 0 ? (
              <span className={styles.morePhotosOverlay}>
                {interpolate(t.hotel.gallery.morePhotosBadge, { count: extraCount })}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <Link to={catalogUrl} className={styles.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{t.hotel.backToCatalog}</span>
        </Link>
      </div>

      <header className={styles.header}>
        <div className={styles.headerMeta}>
          <h1 className={styles.title}>{hotel.name}</h1>
          <p className={styles.address}>
            <MapPin size={16} aria-hidden="true" />
            <span>{hotel.address}</span>
          </p>
          {hotel.rating !== undefined ? (
            <div className={styles.ratingRow}>
              <Star size={16} className={styles.ratingStar} aria-hidden="true" />
              <strong>{interpolate(t.hotel.ratingLabel, { rating: hotel.rating.toFixed(1) })}</strong>
              {hotel.reviewsCount !== undefined ? (
                <span className={styles.reviewsText}>
                  · {formatReviewsCount(hotel.reviewsCount, locale)}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        <Link to={roomsUrl} className={styles.primaryLink}>
          {t.hotel.viewRooms}
        </Link>
      </header>

      <nav className={styles.localNav} aria-label={t.hotel.localNavAria}>
        <a href="#about" className={styles.localNavLink}>
          {t.hotel.sections.about}
        </a>
        {hasAmenities ? (
          <a href="#amenities" className={styles.localNavLink}>
            {t.hotel.sections.amenities}
          </a>
        ) : null}
        <a href="#rating" className={styles.localNavLink}>
          {t.hotel.sections.rating}
        </a>
        <a href="#location" className={styles.localNavLink}>
          {t.hotel.sections.location}
        </a>
        {hasContacts ? (
          <a href="#contacts" className={styles.localNavLink}>
            {t.hotel.sections.contacts}
          </a>
        ) : null}
        <Link to={roomsUrl} className={styles.localNavRooms}>
          {t.hotel.sections.rooms}
        </Link>
      </nav>

      <section aria-label={t.hotel.gallery.ariaLabel}>{renderGallery()}</section>

      <section id="about" className={styles.section}>
        <h2 className={styles.sectionTitle}>{t.hotel.sections.about}</h2>
        <div className={styles.readingColumn}>
          {paragraphs.map((paragraph, index) => (
            <p key={index} className={styles.paragraph}>
              {paragraph}
            </p>
          ))}
        </div>
      </section>

      {hasAmenities ? (
        <section id="amenities" className={styles.section}>
          <h2 className={styles.sectionTitle}>{t.hotel.sections.amenities}</h2>
          <ul className={styles.amenitiesGrid}>
            {enabledAmenities.map((key) => (
              <li key={key} className={styles.amenityCard}>
                <Check size={16} className={styles.amenityIcon} aria-hidden="true" />
                <span>{t.hotel.amenities[key]}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section id="rating" className={styles.section}>
        <h2 className={styles.sectionTitle}>{t.hotel.rating.title}</h2>
        <div className={styles.ratingSummary}>
          {hotel.rating !== undefined ? (
            <>
              <span className={styles.ratingValue}>
                <Star size={20} className={styles.ratingStar} aria-hidden="true" />
                <strong>{hotel.rating.toFixed(1)}</strong>
              </span>
              {hotel.reviewsCount !== undefined ? (
                <span className={styles.reviewsText}>
                  {formatReviewsCount(hotel.reviewsCount, locale)}
                </span>
              ) : null}
            </>
          ) : (
            <span className={styles.reviewsText}>{t.hotel.rating.noRatings}</span>
          )}
        </div>
        <HotelRatingWidget
          hotelId={hotel.id}
          onRated={(summary) =>
            setHotel((prev) =>
              prev
                ? {
                    ...prev,
                    rating: summary.rating,
                    reviewsCount: summary.reviewsCount,
                  }
                : prev,
            )
          }
        />
      </section>

      <section id="location" className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>{t.hotel.sections.location}</h2>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.externalLink}
          >
            <span>{t.hotel.location.openGoogleMaps}</span>
            <ExternalLink size={15} aria-hidden="true" />
          </a>
        </div>

        <div className={styles.mapCard}>
          {osmEmbedUrl ? (
            <div className={styles.mapFrameWrap}>
              <iframe
                src={osmEmbedUrl}
                title={interpolate(t.hotel.location.mapTitle, { name: hotel.name })}
                className={styles.mapIframe}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          ) : (
            <div className={styles.mapFallback}>
              <MapPin size={22} aria-hidden="true" />
              <span>{t.hotel.location.noCoordinates}</span>
            </div>
          )}

          <div className={styles.mapInfo}>
            <p className={styles.mapAddressRow}>
              <MapPin size={15} className={styles.mapAddressIcon} aria-hidden="true" />
              <span className={styles.mapAddress}>{hotel.address}</span>
            </p>

            <div className={styles.mapActions}>
              {osmFullUrl ? (
                <a
                  href={osmFullUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.mapActionLink}
                >
                  <span>{t.hotel.location.openOpenStreetMap}</span>
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              ) : null}
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.mapActionLink}
              >
                <span>{t.hotel.location.openGoogleMaps}</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {hasContacts ? (
        <section id="contacts" className={styles.section}>
          <h2 className={styles.sectionTitle}>{t.hotel.sections.contacts}</h2>
          <dl className={styles.contactsGrid}>
            {contactEntries.map(([key, value]) => (
              <div key={key} className={styles.contactItem}>
                <dt>
                  {key === 'phone' ? <Phone size={14} aria-hidden="true" /> : null}
                  {key === 'email' ? <Mail size={14} aria-hidden="true" /> : null}
                  {key === 'website' ? <Globe size={14} aria-hidden="true" /> : null}
                  <span>{t.hotel.contacts[key]}</span>
                </dt>
                <dd>
                  {key === 'email' ? (
                    <a href={`mailto:${value}`}>{value}</a>
                  ) : key === 'phone' ? (
                    <a href={`tel:${value}`}>{value}</a>
                  ) : key === 'website' ? (
                    <a href={value} target="_blank" rel="noopener noreferrer">
                      {value}
                    </a>
                  ) : (
                    value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      <div className={styles.bottomCta}>
        <Link to={roomsUrl} className={styles.primaryLink}>
          {t.hotel.viewRooms}
        </Link>
      </div>

      <ImageLightbox
        images={images}
        initialIndex={lightboxIndex ?? 0}
        isOpen={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
      />
    </div>
  );
}
