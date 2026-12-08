import { ImageOff, MapPin, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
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
const INPUT_DEBOUNCE_MS = 450;

function parsePriceInput(raw: string): number | undefined {
  if (raw.trim() === '') return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function HotelsCatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings } = useDevSettings();
  const { locale, t } = useLocale();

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

  const searchDebounceRef = useRef<number | null>(null);
  const priceDebounceRef = useRef<number | null>(null);

  const clearSearchDebounce = useCallback(() => {
    if (searchDebounceRef.current !== null) {
      window.clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }
  }, []);

  const clearPriceDebounce = useCallback(() => {
    if (priceDebounceRef.current !== null) {
      window.clearTimeout(priceDebounceRef.current);
      priceDebounceRef.current = null;
    }
  }, []);

  useEffect(() => {
    setSearchInput((prev) =>
      (prev.trim() || undefined) === queryParams.query ? prev : (queryParams.query ?? ''),
    );
  }, [queryParams.query]);

  useEffect(() => {
    setMinPriceInput((prev) =>
      parsePriceInput(prev) === queryParams.minPrice
        ? prev
        : queryParams.minPrice !== undefined
          ? String(queryParams.minPrice)
          : '',
    );
  }, [queryParams.minPrice]);

  useEffect(() => {
    setMaxPriceInput((prev) =>
      parsePriceInput(prev) === queryParams.maxPrice
        ? prev
        : queryParams.maxPrice !== undefined
          ? String(queryParams.maxPrice)
          : '',
    );
  }, [queryParams.maxPrice]);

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

  // Live debounced price filter updates without blur or losing input focus
  useEffect(() => {
    const nextMin = parsePriceInput(minPriceInput);
    const nextMax = parsePriceInput(maxPriceInput);
    if (nextMin === queryParams.minPrice && nextMax === queryParams.maxPrice) {
      return;
    }

    clearPriceDebounce();
    priceDebounceRef.current = window.setTimeout(() => {
      priceDebounceRef.current = null;
      updateUrlParams({ minPrice: nextMin, maxPrice: nextMax }, true, { replace: true });
    }, INPUT_DEBOUNCE_MS);

    return clearPriceDebounce;
  }, [
    minPriceInput,
    maxPriceInput,
    queryParams.minPrice,
    queryParams.maxPrice,
    updateUrlParams,
    clearPriceDebounce,
  ]);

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
    clearSearchDebounce();
    updateUrlParams({ query: searchInput.trim() || undefined }, true);
  };

  const applyPriceImmediately = () => {
    clearPriceDebounce();
    const nextMin = parsePriceInput(minPriceInput);
    const nextMax = parsePriceInput(maxPriceInput);
    if (nextMin !== queryParams.minPrice || nextMax !== queryParams.maxPrice) {
      updateUrlParams({ minPrice: nextMin, maxPrice: nextMax }, true);
    }
  };

  const handleResetAll = () => {
    clearSearchDebounce();
    clearPriceDebounce();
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
            {hasAnyFilters ? <span className={styles.activeFilterDot} aria-hidden="true" /> : null}
          </button>
        </form>
      </header>

      <div className={styles.layout}>
        <aside
          className={`${styles.filtersPanel} ${mobileFiltersOpen ? styles.filtersPanelOpen : ''}`}
          aria-label={t.catalog.filtersTitle}
        >
          <div className={styles.filtersHeader}>
            <h2 className={styles.filtersTitle}>{t.catalog.filtersTitle}</h2>
            <div className={styles.filtersHeaderActions}>
              {hasAnyFilters ? (
                <button type="button" className={styles.resetLink} onClick={handleResetAll}>
                  {t.catalog.resetFilters}
                </button>
              ) : null}
              <button
                type="button"
                className={styles.mobileFiltersClose}
                onClick={() => setMobileFiltersOpen(false)}
                aria-label={t.common.actions.close}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          <p className={styles.filtersHint}>{t.catalog.filtersRuleHint}</p>

          <fieldset className={styles.filterGroup}>
            <legend className={styles.groupTitle}>{t.catalog.priceGroupTitle}</legend>
            <div className={styles.priceRow}>
              <label className={styles.inputLabel}>
                <span>{t.catalog.priceMinLabel}</span>
                <input
                  type="number"
                  min={0}
                  step={50}
                  inputMode="numeric"
                  className={styles.numberInput}
                  value={minPriceInput}
                  onChange={(event) => setMinPriceInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyPriceImmediately();
                  }}
                  placeholder="0"
                />
              </label>
              <label className={styles.inputLabel}>
                <span>{t.catalog.priceMaxLabel}</span>
                <input
                  type="number"
                  min={0}
                  step={50}
                  inputMode="numeric"
                  className={styles.numberInput}
                  value={maxPriceInput}
                  onChange={(event) => setMaxPriceInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyPriceImmediately();
                  }}
                  placeholder="10000"
                />
              </label>
            </div>
          </fieldset>

          <div className={styles.filterGroup}>
            <label htmlFor="catalog-guests" className={styles.groupTitle}>
              {t.catalog.guestsLabel}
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
              <option value="">{t.catalog.guestsAny}</option>
              {GUEST_OPTIONS.map((count) => (
                <option key={count} value={count}>
                  {interpolate(t.catalog.guestsOption, { count })}
                </option>
              ))}
            </select>
          </div>

          <fieldset className={styles.filterGroup}>
            <legend className={styles.groupTitle}>{t.catalog.roomTypesTitle}</legend>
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
                    <span>{t.catalog.roomTypes[type]}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </aside>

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
                            <span>{t.catalog.noPhoto}</span>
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
                                  {interpolate(t.catalog.ratingReviews, {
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
                        <Link to={`/hotels/${hotel.id}`} className={styles.viewHotelButton}>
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
