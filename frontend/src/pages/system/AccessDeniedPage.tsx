import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import styles from './SystemPage.module.css';

export function AccessDeniedPage() {
  const { role } = useAuth();
  const { t } = useLocale();
  const roleLabel = role ? t.common.roles[role] : t.common.roles.GUEST;

  return (
    <section className={styles.card}>
      <span className={`${styles.codeBadge} ${styles.danger}`}>
        <ShieldAlert size={20} aria-hidden="true" />
        <span>{t.errors.system.accessDeniedCode}</span>
      </span>
      <h1 className={styles.title}>{t.errors.system.accessDeniedTitle}</h1>
      <p className={styles.description}>{t.errors.system.accessDeniedDescription}</p>
      <p className={styles.hint}>
        {interpolate(t.errors.system.accessDeniedRoleHint, { role: roleLabel })}
      </p>
      <div className={styles.actions}>
        <Link to="/hotels" className={styles.primaryLink}>
          {t.common.actions.backToCatalog}
        </Link>
        <Link to="/login" className={styles.secondaryLink}>
          {t.errors.system.goToLogin}
        </Link>
      </div>
    </section>
  );
}
