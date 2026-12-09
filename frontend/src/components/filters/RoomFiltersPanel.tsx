import { X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { KNOWN_ROOM_TYPES, type RoomFilterParams } from '@/types';
import {
  addDaysToIso,
  getTodayInTimezone,
  isDateRangeInvalid,
} from '@/utils/stayDates';
import styles from './RoomFiltersPanel.module.css';

const GUEST_OPTIONS = [1, 2, 3, 4, 5] as const;
const PRICE_DEBOUNCE_MS = 450;

function parsePriceInput(raw: string): number | undefined {
  if (raw.trim() === '') return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export interface RoomFiltersPanelProps {
  filters: RoomFilterParams;
  onChange: (patch: Partial<RoomFilterParams>, options?: { replace?: boolean }) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
  hint?: string;
  mobileOpen: boolean;
  onMobileClose: () => void;
  idPrefix: string;
  extraFilters?: ReactNode;
}

export function RoomFiltersPanel({
  filters,
  onChange,
  onReset,
  hasActiveFilters,
  hint,
  mobileOpen,
  onMobileClose,
  idPrefix,
  extraFilters,
}: RoomFiltersPanelProps) {
  const { t } = useLocale();
  const todayIso = useMemo(() => getTodayInTimezone(), []);

  const [minPriceInput, setMinPriceInput] = useState(
    filters.minPrice !== undefined ? String(filters.minPrice) : '',
  );
  const [maxPriceInput, setMaxPriceInput] = useState(
    filters.maxPrice !== undefined ? String(filters.maxPrice) : '',
  );

  const priceDebounceRef = useRef<number | null>(null);

  const clearPriceDebounce = useCallback(() => {
    if (priceDebounceRef.current !== null) {
      window.clearTimeout(priceDebounceRef.current);
      priceDebounceRef.current = null;
    }
  }, []);

  useEffect(() => {
    setMinPriceInput((prev) =>
      parsePriceInput(prev) === filters.minPrice
        ? prev
        : filters.minPrice !== undefined
          ? String(filters.minPrice)
          : '',
    );
  }, [filters.minPrice]);

  useEffect(() => {
    setMaxPriceInput((prev) =>
      parsePriceInput(prev) === filters.maxPrice
        ? prev
        : filters.maxPrice !== undefined
          ? String(filters.maxPrice)
          : '',
    );
  }, [filters.maxPrice]);

  useEffect(() => {
    const nextMin = parsePriceInput(minPriceInput);
    const nextMax = parsePriceInput(maxPriceInput);
    if (nextMin === filters.minPrice && nextMax === filters.maxPrice) {
      return;
    }

    clearPriceDebounce();
    priceDebounceRef.current = window.setTimeout(() => {
      priceDebounceRef.current = null;
      onChange({ minPrice: nextMin, maxPrice: nextMax }, { replace: true });
    }, PRICE_DEBOUNCE_MS);

    return clearPriceDebounce;
  }, [
    minPriceInput,
    maxPriceInput,
    filters.minPrice,
    filters.maxPrice,
    onChange,
    clearPriceDebounce,
  ]);

  const emitImmediateChange = useCallback(
    (patch: Partial<RoomFilterParams>) => {
      clearPriceDebounce();
      const pendingMin = parsePriceInput(minPriceInput);
      const pendingMax = parsePriceInput(maxPriceInput);
      const pricePatch: Partial<RoomFilterParams> = {};
      if (pendingMin !== filters.minPrice) {
        pricePatch.minPrice = pendingMin;
      }
      if (pendingMax !== filters.maxPrice) {
        pricePatch.maxPrice = pendingMax;
      }
      onChange({ ...pricePatch, ...patch });
    },
    [clearPriceDebounce, minPriceInput, maxPriceInput, filters.minPrice, filters.maxPrice, onChange],
  );

  const applyPriceImmediately = () => {
    clearPriceDebounce();
    const nextMin = parsePriceInput(minPriceInput);
    const nextMax = parsePriceInput(maxPriceInput);
    if (nextMin !== filters.minPrice || nextMax !== filters.maxPrice) {
      onChange({ minPrice: nextMin, maxPrice: nextMax });
    }
  };

  const toggleRoomType = (roomType: string) => {
    const current = new Set(filters.roomTypes ?? []);
    if (current.has(roomType)) {
      current.delete(roomType);
    } else {
      current.add(roomType);
    }
    const next = Array.from(current);
    emitImmediateChange({ roomTypes: next.length > 0 ? next : undefined });
  };

  const handleReset = () => {
    clearPriceDebounce();
    setMinPriceInput('');
    setMaxPriceInput('');
    onReset();
  };

  const hasDateValues = Boolean(filters.dateFrom || filters.dateTo);
  const dateInvalid = isDateRangeInvalid(filters.dateFrom, filters.dateTo);
  const minDateTo = filters.dateFrom
    ? addDaysToIso(filters.dateFrom, 1)
    : addDaysToIso(todayIso, 1);

  return (
    <aside
      className={`${styles.filtersPanel} ${mobileOpen ? styles.filtersPanelOpen : ''}`}
      aria-label={t.catalog.filtersTitle}
    >
      <div className={styles.filtersHeader}>
        <h2 className={styles.filtersTitle}>{t.catalog.filtersTitle}</h2>
        <div className={styles.filtersHeaderActions}>
          {hasActiveFilters ? (
            <button type="button" className={styles.resetLink} onClick={handleReset}>
              {t.catalog.resetFilters}
            </button>
          ) : null}
          <button
            type="button"
            className={styles.mobileFiltersClose}
            onClick={onMobileClose}
            aria-label={t.common.actions.close}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {hint ? <p className={styles.filtersHint}>{hint}</p> : null}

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
        <label htmlFor={`${idPrefix}-guests`} className={styles.groupTitle}>
          {t.catalog.guestsLabel}
        </label>
        <select
          id={`${idPrefix}-guests`}
          className={styles.select}
          value={filters.guests ?? ''}
          onChange={(event) => {
            const val = event.target.value ? Number(event.target.value) : undefined;
            emitImmediateChange({ guests: val });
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
            const checked = filters.roomTypes?.includes(type) ?? false;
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

      <fieldset className={styles.filterGroup}>
        <div className={styles.groupHeaderRow}>
          <legend className={styles.groupTitle}>{t.catalog.datesGroupTitle}</legend>
          {hasDateValues ? (
            <button
              type="button"
              className={styles.clearInlineButton}
              onClick={() => emitImmediateChange({ dateFrom: undefined, dateTo: undefined })}
            >
              {t.catalog.clearDates}
            </button>
          ) : null}
        </div>
        <div className={styles.datesStack}>
          <label className={styles.inputLabel} htmlFor={`${idPrefix}-date-from`}>
            <span>{t.catalog.dateFromLabel}</span>
            <input
              id={`${idPrefix}-date-from`}
              type="date"
              min={todayIso}
              className={styles.dateInput}
              value={filters.dateFrom ?? ''}
              aria-invalid={dateInvalid}
              onChange={(event) =>
                emitImmediateChange({ dateFrom: event.target.value || undefined })
              }
            />
          </label>
          <label className={styles.inputLabel} htmlFor={`${idPrefix}-date-to`}>
            <span>{t.catalog.dateToLabel}</span>
            <input
              id={`${idPrefix}-date-to`}
              type="date"
              min={minDateTo}
              className={styles.dateInput}
              value={filters.dateTo ?? ''}
              aria-invalid={dateInvalid}
              onChange={(event) =>
                emitImmediateChange({ dateTo: event.target.value || undefined })
              }
            />
          </label>
        </div>
        {dateInvalid ? (
          <p className={styles.dateError} role="alert">
            {t.catalog.dateRangeInvalid}
          </p>
        ) : (
          <p className={styles.groupHint}>{t.catalog.datesHint}</p>
        )}
      </fieldset>

      {extraFilters}
    </aside>
  );
}
