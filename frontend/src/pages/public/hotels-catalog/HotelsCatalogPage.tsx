import { ImageOff, MapPin, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { RoomFiltersPanel } from '@/components/filters/RoomFiltersPanel';
import { FallbackImage } from '@/components/media/FallbackImage';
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
import type {
  HotelAmenityKey,
  HotelCatalogItem,
  HotelSortOption,
  HotelsQueryParams,
  PaginatedResult,
  RoomFilterParams,
} from '@/types';
import { formatFromPricePerNight, formatReviewsCount } from '@/utils/formatters';
import {
  buildCatalogSearchParams,
  buildRoomFilterQueryString,
  hasAnyFilterInput,
  parseCatalogSearchParams,
} from '@/utils/validation';
import styles from './HotelsCatalogPage.module.css';

const INPUT_DEBOUNCE_MS = 450;
const MIN_RATING_OPTIONS = [4, 4.5, 4.8] as const;

export function HotelsCatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings } = useDevSettings();
  const { locale, t } = useLocale();

  const queryParams = useMemo(() => parseCatalogSearchParams(searchParams), [searchParams]);

  const [searchInput, setSearchInput] = useState(queryParams.query ?? '');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [result, setResult] = useState<PaginatedResult<HotelCatalogItem> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const searchDebounceRef = useRef<number | null>(null);

  const clearSearchDebounce = useCallback(() => {
    if (searchDebounceRef.current !== null) {
      window.clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }
  }, []);

  useEffect(() => {
    setSearchInput((prev) =>
      (prev.trim() || undefined) === queryParams.query ? prev : (queryParams.query ?? ''),
    );
  }, [queryParams.query]);

  const updateUrlParams = useCallback(
    (patch: Partial<HotelsQueryParams>, resetPage = true, options?: { replace?: boolean }) => {
      const merged: HotelsQueryParams = {
        ...queryParams,
        ...patch,
        page: resetPage ? 1 : (patch.page ?? queryParams.page ?? 1),
      };
      setSearchParams(buildCatalogSearchParams(merged), options);
    },
    [queryParams, setSearchParams],
  );

  // Live debounced search on input change
  useEffect(() => {
    const normalizedQuery = searchInput.trim() || undefined;
    if (normalizedQuery === queryParams.query) {
      return;
    }

    clearSearchDebounce();
    searchDebounceRef.current = window.setTimeout(() => {
      searchDebounceRef.current = null;
      updateUrlParams({ query: normalizedQuery }, true, { replace: true });
    }, INPUT_DEBOUNCE_MS);

    return clearSearchDebounce;
  }, [searchInput, queryParams.query, updateUrlParams, clearSearchDebounce]);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setErrorMessage(null);

    getServices()
      .hotels.listCatalog(queryParams)
      .then((data) => {
        if (!cancelled) {
          setResult(data);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setErrorMessage(getUserErrorMessage(error));
          if (isApiError(error) && error.status === 503) {
            setResult(null);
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
  }, [queryParams, settings.dataSource, settings.delayMs, settings.scenario, reloadKey]);

  const hasRoomFilterInputs = hasAnyFilterInput(queryParams);
  const hasCatalogFilterInputs = hasRoomFilterInputs || queryParams.minRating !== undefined;
  const hasAnyFilters = Boolean(queryParams.query || hasCatalogFilterInputs);
  const carriedFilterQuery = useMemo(
    () => buildRoomFilterQueryString(queryParams),
    [queryParams],
  );
  const minRatingOptions = useMemo(() => {
    const base: number[] = [...MIN_RATING_OPTIONS];
    if (
      queryParams.minRating !== undefined &&
      !base.includes(queryParams.minRating)
    ) {
      base.push(queryParams.minRating);
      base.sort((a, b) => a - b);
    }
    return base;
  }, [queryParams.minRating]);

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    clearSearchDebounce();
    updateUrlParams({ query: searchInput.trim() || undefined }, true);
  };

  const handleRoomFiltersChange = useCallback(
    (patch: Partial<RoomFilterParams>, options?: { replace?: boolean }) => {
      updateUrlParams(patch, true, options);
    },
    [updateUrlParams],
  );

  const handleResetAll = useCallback(() => {
    clearSearchDebounce();
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  }, [clearSearchDebounce, setSearchParams]);

  const handleResetRoomFilters = useCallback(() => {
    updateUrlParams(
      {
        minPrice: undefined,
        maxPrice: undefined,
        guests: undefined,
        roomTypes: undefined,
        dateFrom: undefined,
        dateTo: undefined,
        minRating: undefined,
      },
      true,
    );
  }, [updateUrlParams]);

  const handlePageChange = (nextPage: number) => {
    updateUrlParams({ page: nextPage }, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div>
          <h1 className={styles.title}>{t.catalog.title}</h1>
          <p className={styles.subtitle}>{t.catalog.subtitle}</p>
        </div>

        <form className={styles.searchForm} onSubmit={handleSearchSubmit} role="search">
          <label htmlFor="catalog-search" className="sr-only">
            {t.catalog.searchLabel}
          </label>
          <div className={styles.searchInputWrap}>
            <Search size={18} className={styles.searchIcon} aria-hidden="true" />
            <input
              id="catalog-search"
              type="search"
              className={styles.searchInput}
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={t.catalog.searchPlaceholder}
            />
            {searchInput ? (
              <button
                type="button"
                className={styles.clearSearchBtn}
                onClick={() => {
                  clearSearchDebounce();
                  setSearchInput('');
                  updateUrlParams({ query: undefined }, true);
                }}
                aria-label={t.catalog.clearSearch}
              >
                <X size={16} aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <Button type="submit" variant="primary">
            {t.catalog.searchButton}
          </Button>
          <button
            type="button"
            className={styles.mobileFilterTrigger}
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            aria-expanded={mobileFiltersOpen}
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
            <span>{t.catalog.filtersTitle}</span>
            {hasCatalogFilterInputs ? (
              <span className={styles.activeFilterDot} aria-hidden="true" />
            ) : null}
          </button>
        </form>
      </header>

      <div className={styles.layout}>
        <RoomFiltersPanel
          filters={queryParams}
          onChange={handleRoomFiltersChange}
          onReset={handleResetRoomFilters}
          hasActiveFilters={hasCatalogFilterInputs}
          hint={t.catalog.filtersRuleHint}
          mobileOpen={mobileFiltersOpen}
          onMobileClose={() => setMobileFiltersOpen(false)}
          idPrefix="catalog"
          extraFilters={
            <div className={styles.ratingFilterGroup}>
              <label htmlFor="catalog-min-rating" className={styles.ratingFilterLabel}>
                <Star size={14} className={styles.ratingStar} aria-hidden="true" />
                <span>{t.catalog.minRatingLabel}</span>
              </label>
              <select
                id="catalog-min-rating"
                className={styles.select}
                value={queryParams.minRating !== undefined ? String(queryParams.minRating) : ''}
                onChange={(event) => {
                  const val = event.target.value ? Number(event.target.value) : undefined;
                  updateUrlParams({ minRating: val }, true);
                }}
              >
                <option value="">{t.catalog.minRatingAny}</option>
                {minRatingOptions.map((value) => (
                  <option key={value} value={String(value)}>
                    {interpolate(t.catalog.minRatingOption, { rating: value.toFixed(1) })}
                  </option>
                ))}
              </select>
              <p className={styles.ratingFilterHint}>{t.catalog.minRatingHint}</p>
            </div>
          }
        />

        <section className={styles.resultsArea}>
          <div className={styles.toolbar}>
            <p className={styles.resultsCount}>
              {result ? interpolate(t.catalog.resultsCount, { count: result.total }) : ''}
            </p>
            <label className={styles.sortField}>
              <span>{t.catalog.sortLabel}:</span>
              <select
                className={styles.select}
                value={queryParams.sort ?? 'price_asc'}
                onChange={(event) =>
                  updateUrlParams({ sort: event.target.value as HotelSortOption }, true)
                }
              >
                <option value="price_asc">{t.catalog.sortOptions.price_asc}</option>
                <option value="price_desc">{t.catalog.sortOptions.price_desc}</option>
                <option value="rating_desc">{t.catalog.sortOptions.rating_desc}</option>
                <option value="name_asc">{t.catalog.sortOptions.name_asc}</option>
                <option value="name_desc">{t.catalog.sortOptions.name_desc}</option>
              </select>
            </label>
          </div>

          {isLoading ? (
            <LoadingState />
          ) : errorMessage ? (
            <ErrorState
              message={errorMessage}
              onRetry={() => setReloadKey((prev) => prev + 1)}
              action={
                <Link to="/503" className={styles.secondaryLink}>
                  503
                </Link>
              }
            />
          ) : result && result.items.length === 0 ? (
            hasAnyFilters ? (
              <EmptyState
                title={t.catalog.emptyNoMatchesTitle}
                description={t.catalog.emptyNoMatchesDescription}
                action={
                  <Button variant="secondary" onClick={handleResetAll}>
                    {t.catalog.resetFilters}
                  </Button>
                }
              />
            ) : (
              <EmptyState
                title={t.catalog.emptyNoHotelsTitle}
                description={t.catalog.emptyNoHotelsDescription}
              />
            )
          ) : result ? (
            <>
              <div className={styles.cardsList}>
                {result.items.map(({ hotel, minPricePerNight }, index) => {
                  const previewAmenities = (
                    Object.entries(hotel.amenities) as [HotelAmenityKey, boolean][]
                  )
                    .filter(([, enabled]) => enabled)
                    .slice(0, 4)
                    .map(([key]) => key);

                  const hotelUrl = `/hotels/${hotel.id}${carriedFilterQuery}`;

                  return (
                    <article key={hotel.id} className={styles.card}>
                      <Link to={hotelUrl} className={styles.cardMedia}>
                        {hotel.coverImageUrl ? (
                          <FallbackImage
                            src={hotel.coverImageUrl}
                            alt={hotel.name}
                            fallbackTitle={hotel.name}
                            fallbackSubtitle={hotel.city}
                            className={styles.cardImage}
                            fetchPriority={index === 0 ? 'high' : undefined}
                            loading={index === 0 ? undefined : 'lazy'}
                          />
                        ) : (
                          <div className={styles.cardPlaceholder}>
                            <ImageOff size={24} aria-hidden="true" />
                            <span>{t.catalog.noPhoto}</span>
                          </div>
                        )}
                      </Link>

                      <div className={styles.cardBody}>
                        <div className={styles.cardTop}>
                          <div>
                            <h2 className={styles.cardTitle}>
                              <Link to={hotelUrl}>{hotel.name}</Link>
                            </h2>
                            <p className={styles.cardAddress}>
                              <MapPin size={14} aria-hidden="true" />
                              <span>{hotel.address}</span>
                            </p>
                          </div>

                          {hotel.rating !== undefined ? (
                            <div className={styles.ratingBadge}>
                              <Star size={14} className={styles.ratingStar} aria-hidden="true" />
                              <strong>{hotel.rating.toFixed(1)}</strong>
                              {hotel.reviewsCount !== undefined ? (
                                <span className={styles.reviewsCount}>
                                  {interpolate(t.catalog.ratingReviews, {
                                    count: formatReviewsCount(hotel.reviewsCount, locale),
                                  })}
                                </span>
                              ) : null}
                            </div>
                          ) : null}
                        </div>

                        <p className={styles.cardDescription}>{hotel.shortDescription}</p>

                        {previewAmenities.length > 0 ? (
                          <div className={styles.amenitiesRow}>
                            {previewAmenities.map((key) => (
                              <Badge key={key} tone="neutral">
                                {t.hotel.amenities[key]}
                              </Badge>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      <div className={styles.cardPriceCol}>
                        <span className={styles.priceText}>
                          {formatFromPricePerNight(minPricePerNight, locale)}
                        </span>
                        <Link to={hotelUrl} className={styles.viewHotelButton}>
                          {t.catalog.viewHotel}
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>

              <Pagination
                page={result.page}
                totalPages={result.totalPages}
                onPageChange={handlePageChange}
              />
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}
