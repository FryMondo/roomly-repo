import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { interpolate, uk } from '@/i18n';
import styles from './SystemPage.module.css';

export function AccessDeniedPage() {
  const { role } = useAuth();
  const roleLabel = role ? uk.common.roles[role] : uk.common.roles.GUEST;

  return (
    <section className={styles.card}>
      <span className={`${styles.codeBadge} ${styles.danger}`}>
        <ShieldAlert size={20} aria-hidden="true" />
        <span>{uk.errors.system.accessDeniedCode}</span>
      </span>
      <h1 className={styles.title}>{uk.errors.system.accessDeniedTitle}</h1>
      <p className={styles.description}>{uk.errors.system.accessDeniedDescription}</p>
      <p className={styles.hint}>
        {interpolate(uk.errors.system.accessDeniedRoleHint, { role: roleLabel })}
      </p>
      <div className={styles.actions}>
        <Link to="/hotels" className={styles.primaryLink}>
          {uk.common.actions.backToCatalog}
        </Link>
        <Link to="/login" className={styles.secondaryLink}>
          {uk.errors.system.goToLogin}
        </Link>
      </div>
    </section>
  );
}
