import { FileQuestion } from 'lucide-react';
import { Link } from 'react-router-dom';
import { uk } from '@/i18n';
import styles from './SystemPage.module.css';

export function NotFoundPage() {
  return (
    <section className={styles.card}>
      <span className={styles.codeBadge}>
        <FileQuestion size={20} aria-hidden="true" />
        <span>{uk.errors.system.notFoundCode}</span>
      </span>
      <h1 className={styles.title}>{uk.errors.system.notFoundTitle}</h1>
      <p className={styles.description}>{uk.errors.system.notFoundDescription}</p>
      <div className={styles.actions}>
        <Link to="/hotels" className={styles.primaryLink}>
          {uk.common.actions.backToCatalog}
        </Link>
      </div>
    </section>
  );
}
