import { FileQuestion } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLocale } from '@/context/LocaleContext';
import styles from './SystemPage.module.css';

export function NotFoundPage() {
  const { t } = useLocale();

  return (
    <section className={styles.card}>
      <span className={styles.codeBadge}>
        <FileQuestion size={20} aria-hidden="true" />
        <span>{t.errors.system.notFoundCode}</span>
      </span>
      <h1 className={styles.title}>{t.errors.system.notFoundTitle}</h1>
      <p className={styles.description}>{t.errors.system.notFoundDescription}</p>
      <div className={styles.actions}>
        <Link to="/hotels" className={styles.primaryLink}>
          {t.common.actions.backToCatalog}
        </Link>
      </div>
    </section>
  );
}
