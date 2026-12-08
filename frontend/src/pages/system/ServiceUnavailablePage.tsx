import { ServerCrash } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useLocale } from '@/context/LocaleContext';
import styles from './SystemPage.module.css';

export function ServiceUnavailablePage() {
  const navigate = useNavigate();
  const { t } = useLocale();

  return (
    <section className={styles.card}>
      <span className={`${styles.codeBadge} ${styles.warning}`}>
        <ServerCrash size={20} aria-hidden="true" />
        <span>{t.errors.system.unavailableCode}</span>
      </span>
      <h1 className={styles.title}>{t.errors.system.unavailableTitle}</h1>
      <p className={styles.description}>{t.errors.system.unavailableDescription}</p>
      <div className={styles.actions}>
        <Button variant="primary" onClick={() => navigate(-1)}>
          {t.common.actions.retry}
        </Button>
        <Link to="/hotels" className={styles.secondaryLink}>
          {t.common.actions.backToCatalog}
        </Link>
      </div>
    </section>
  );
}
