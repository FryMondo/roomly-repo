import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import styles from './Pagination.module.css';

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  const { t } = useLocale();

  if (totalPages <= 1) {
    return null;
  }

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <nav className={styles.nav} aria-label={t.common.pagination.ariaLabel}>
      <button
        type="button"
        className={styles.pageButton}
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        aria-label={t.common.actions.previous}
      >
        <ChevronLeft size={16} aria-hidden="true" />
        <span>{t.common.actions.previous}</span>
      </button>

      <ul className={styles.list}>
        {pages.map((pageNumber) => {
          const isCurrent = pageNumber === page;
          return (
            <li key={pageNumber}>
              <button
                type="button"
                className={`${styles.pageButton} ${isCurrent ? styles.active : ''}`}
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => onPageChange(pageNumber)}
              >
                {pageNumber}
              </button>
            </li>
          );
        })}
      </ul>

      <span className={styles.summary}>
        {interpolate(t.common.pagination.pageOf, { page, totalPages })}
      </span>

      <button
        type="button"
        className={styles.pageButton}
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        aria-label={t.common.actions.next}
      >
        <span>{t.common.actions.next}</span>
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}
