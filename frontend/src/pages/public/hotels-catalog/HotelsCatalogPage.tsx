import { ImageOff, MapPin, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Pagination } from '@/components/ui/Pagination';
import { useDevSettings } from '@/context/DevSettingsContext';
import { interpolate, uk } from '@/i18n';
import { getServices } from '@/services';
import {
  KNOWN_ROOM_TYPES,
  type HotelAmenityKey,
  type HotelCatalogItem,
  type HotelSortOption,
  type HotelsQueryParams,
  type PaginatedResult,
} from '@/types';
import { formatFromPricePerNight } from '@/utils/formatters';
import { buildCatalogSearchParams, parseCatalogSearchParams } from '@/utils/validation';
import styles from './HotelsCatalogPage.module.css';

const GUEST_OPTIONS = [1, 2, 3, 4, 5] as const;

export function HotelsCatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings } = useDevSettings();

  const queryParams = useMemo(() => parseCatalogSearchParams(searchParams), [searchParams]);

  const [searchInput, setSearchInput] = useState(queryParams.query ?? '');
  const [minPriceInput, setMinPriceInput] = useState(
    queryParams.minPrice !== undefined ? String(queryParams.minPrice) : '',
  );
  const [maxPriceInput, setMaxPriceInput] = useState(
    queryParams.maxPrice !== undefined ? String(queryParams.maxPrice) : '',
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [result, setResult] = useState<PaginatedResult<HotelCatalogItem> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setSearchInput(queryParams.query ?? '');
    setMinPriceInput(queryParams.minPrice !== undefined ? String(queryParams.minPrice) : '');
    setMaxPriceInput(queryParams.maxPrice !== undefined ? String(queryParams.maxPrice) : '');
  }, [queryParams.query, queryParams.minPrice, queryParams.maxPrice]);

  const updateUrlParams = useCallback(
    (patch: Partial<HotelsQueryParams>, resetPage = true) => {
      const merged: HotelsQueryParams = {
        ...queryParams,
        ...patch,
        page: resetPage ? 1 : (patch.page ?? queryParams.page ?? 1),
      };
      setSearchParams(buildCatalogSearchParams(merged));
    },
    [queryParams, setSearchParams],
  );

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

  const hasAnyFilters = Boolean(
    queryParams.query ||
      queryParams.minPrice !== undefined ||
      queryParams.maxPrice !== undefined ||
      queryParams.guests !== undefined ||
      (queryParams.roomTypes && queryParams.roomTypes.length > 0),
  );

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    updateUrlParams({ query: searchInput.trim() || undefined }, true);
  };

  const handleResetAll = () => {
    setSearchInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setSearchParams(new URLSearchParams());
  };

  const toggleRoomType = (roomType: string) => {
    const current = new Set(queryParams.roomTypes ?? []);
    if (current.has(roomType)) {
      current.delete(roomType);
    } else {
      current.add(roomType);
    }
    const next = Array.from(current);
    updateUrlParams({ roomTypes: next.length > 0 ? next : undefined }, true);
  };

  const handlePriceBlur = () => {
    const parsedMin = minPriceInput.trim() !== '' ? Number(minPriceInput) : undefined;
    const parsedMax = maxPriceInput.trim() !== '' ? Number(maxPriceInput) : undefined;
    const nextMin = parsedMin !== undefined && Number.isFinite(parsedMin) && parsedMin >= 0 ? parsedMin : undefined;
    const nextMax = parsedMax !== undefined && Number.isFinite(parsedMax) && parsedMax >= 0 ? parsedMax : undefined;
    if (nextMin !== queryParams.minPrice || nextMax !== queryParams.maxPrice) {
      updateUrlParams({ minPrice: nextMin, maxPrice: nextMax }, true);
    }
  };

  const handlePageChange = (nextPage: number) => {
    updateUrlParams({ page: nextPage }, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div>
          <h1 className={styles.title}>{uk.catalog.title}</h1>
          <p className={styles.subtitle}>{uk.catalog.subtitle}</p>
        </div>

        <form className={styles.searchForm} onSubmit={handleSearchSubmit} role="search">
          <label htmlFor="catalog-search" className="sr-only">
            {uk.catalog.searchLabel}
          </label>
          <div className={styles.searchInputWrap}>
            <Search size={18} className={styles.searchIcon} aria-hidden="true" />
            <input
              id="catalog-search"
              type="search"
              className={styles.searchInput}
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={uk.catalog.searchPlaceholder}
            />
            {searchInput ? (
              <button
                type="button"
                className={styles.clearSearchBtn}
                onClick={() => {
                  setSearchInput('');
                  updateUrlParams({ query: undefined }, true);
                }}
                aria-label={uk.catalog.clearSearch}
              >
                <X size={16} aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <Button type="submit" variant="primary">
            {uk.common.nav.catalog === 'Каталог готелів' ? 'Знайти' : 'Пошук'}
          </Button>
          <button
            type="button"
            className={styles.mobileFilterTrigger}
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            aria-expanded={mobileFiltersOpen}
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
            <span>{uk.catalog.filtersTitle}</span>
          </button>
        </form>
      </header>

      <div className={styles.layout}>
        <aside
          className={`${styles.filtersPanel} ${mobileFiltersOpen ? styles.filtersPanelOpen : ''}`}
          aria-label={uk.catalog.filtersTitle}
        >
          <div className={styles.filtersHeader}>
            <h2 className={styles.filtersTitle}>{uk.catalog.filtersTitle}</h2>
            {hasAnyFilters ? (
              <button type="button" className={styles.resetLink} onClick={handleResetAll}>
                {uk.catalog.resetFilters}
              </button>
            ) : null}
          </div>

          <p className={styles.filtersHint}>{uk.catalog.filtersRuleHint}</p>

          <fieldset className={styles.filterGroup}>
            <legend className={styles.groupTitle}>{uk.catalog.priceGroupTitle}</legend>
            <div className={styles.priceRow}>
              <label className={styles.inputLabel}>
                <span>{uk.catalog.priceMinLabel}</span>
                <input
                  type="number"
                  min={0}
                  step={50}
                  inputMode="numeric"
                  className={styles.numberInput}
                  value={minPriceInput}
                  onChange={(event) => setMinPriceInput(event.target.value)}
                  onBlur={handlePriceBlur}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') handlePriceBlur();
                  }}
                  placeholder="0"
                />
              </label>
              <label className={styles.inputLabel}>
                <span>{uk.catalog.priceMaxLabel}</span>
                <input
                  type="number"
                  min={0}
                  step={50}
                  inputMode="numeric"
                  className={styles.numberInput}
                  value={maxPriceInput}
                  onChange={(event) => setMaxPriceInput(event.target.value)}
                  onBlur={handlePriceBlur}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') handlePriceBlur();
                  }}
                  placeholder="10000"
                />
              </label>
            </div>
          </fieldset>

          <div className={styles.filterGroup}>
            <label htmlFor="catalog-guests" className={styles.groupTitle}>
              {uk.catalog.guestsLabel}
            </label>
            <select
              id="catalog-guests"
              className={styles.select}
              value={queryParams.guests ?? ''}
              onChange={(event) => {
                const val = event.target.value ? Number(event.target.value) : undefined;
                updateUrlParams({ guests: val }, true);
              }}
            >
              <option value="">{uk.catalog.guestsAny}</option>
              {GUEST_OPTIONS.map((count) => (
                <option key={count} value={count}>
                  {interpolate(uk.catalog.guestsOption, { count })}
                </option>
              ))}
            </select>
          </div>

          <fieldset className={styles.filterGroup}>
            <legend className={styles.groupTitle}>{uk.catalog.roomTypesTitle}</legend>
            <div className={styles.checkboxList}>
              {KNOWN_ROOM_TYPES.map((type) => {
                const checked = queryParams.roomTypes?.includes(type) ?? false;
                return (
                  <label key={type} className={styles.checkboxRow}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRoomType(type)}
                    />
                    <span>{uk.catalog.roomTypes[type]}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </aside>

        <section className={styles.resultsArea}>
          <div className={styles.toolbar}>
            <p className={styles.resultsCount}>
              {result ? interpolate(uk.catalog.resultsCount, { count: result.total }) : ''}
            </p>
            <label className={styles.sortField}>
              <span>{uk.catalog.sortLabel}:</span>
              <select
                className={styles.select}
                value={queryParams.sort ?? 'price_asc'}
                onChange={(event) =>
                  updateUrlParams({ sort: event.target.value as HotelSortOption }, true)
                }
              >
                <option value="price_asc">{uk.catalog.sortOptions.price_asc}</option>
                <option value="price_desc">{uk.catalog.sortOptions.price_desc}</option>
                <option value="name_asc">{uk.catalog.sortOptions.name_asc}</option>
                <option value="name_desc">{uk.catalog.sortOptions.name_desc}</option>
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
                title={uk.catalog.emptyNoMatchesTitle}
                description={uk.catalog.emptyNoMatchesDescription}
                action={
                  <Button variant="secondary" onClick={handleResetAll}>
                    {uk.catalog.resetFilters}
                  </Button>
                }
              />
            ) : (
              <EmptyState
                title={uk.catalog.emptyNoHotelsTitle}
                description={uk.catalog.emptyNoHotelsDescription}
              />
            )
          ) : result ? (
            <>
              <div className={styles.cardsList}>
                {result.items.map(({ hotel, minPricePerNight }) => {
                  const previewAmenities = (
                    Object.entries(hotel.amenities) as [HotelAmenityKey, boolean][]
                  )
                    .filter(([, enabled]) => enabled)
                    .slice(0, 4)
                    .map(([key]) => key);

                  return (
                    <article key={hotel.id} className={styles.card}>
                      <Link to={`/hotels/${hotel.id}`} className={styles.cardMedia}>
                        {hotel.coverImageUrl ? (
                          <img
                            src={hotel.coverImageUrl}
                            alt={hotel.name}
                            className={styles.cardImage}
                            loading="lazy"
                          />
                        ) : (
                          <div className={styles.cardPlaceholder}>
                            <ImageOff size={24} aria-hidden="true" />
                            <span>{uk.catalog.noPhoto}</span>
                          </div>
                        )}
                      </Link>

                      <div className={styles.cardBody}>
                        <div className={styles.cardTop}>
                          <div>
                            <h2 className={styles.cardTitle}>
                              <Link to={`/hotels/${hotel.id}`}>{hotel.name}</Link>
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
                                  {interpolate(uk.catalog.ratingReviews, {
                                    count: hotel.reviewsCount,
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
                                {uk.hotel.amenities[key]}
                              </Badge>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      <div className={styles.cardPriceCol}>
                        <span className={styles.priceText}>
                          {formatFromPricePerNight(minPricePerNight)}
                        </span>
                        <Link to={`/hotels/${hotel.id}`} className={styles.viewHotelButton}>
                          {uk.catalog.viewHotel}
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
