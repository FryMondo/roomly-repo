import { ServerCrash } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { uk } from '@/i18n';
import styles from './SystemPage.module.css';

export function ServiceUnavailablePage() {
  const navigate = useNavigate();

  return (
    <section className={styles.card}>
      <span className={`${styles.codeBadge} ${styles.warning}`}>
        <ServerCrash size={20} aria-hidden="true" />
        <span>{uk.errors.system.unavailableCode}</span>
      </span>
      <h1 className={styles.title}>{uk.errors.system.unavailableTitle}</h1>
      <p className={styles.description}>{uk.errors.system.unavailableDescription}</p>
      <div className={styles.actions}>
        <Button variant="primary" onClick={() => navigate(-1)}>
          {uk.common.actions.retry}
        </Button>
        <Link to="/hotels" className={styles.secondaryLink}>
          {uk.common.actions.backToCatalog}
        </Link>
      </div>
    </section>
  );
}
