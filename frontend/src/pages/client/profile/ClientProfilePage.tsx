import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { uk } from '@/i18n';
import styles from '../ClientPages.module.css';

export function ClientProfilePage() {
  const { user } = useAuth();

  return (
    <div className={styles.panel}>
      <div className={styles.headerRow}>
        <h1 className={styles.title}>{uk.cabinets.client.profileTitle}</h1>
        {user ? <Badge tone="brand">{uk.common.roles[user.role]}</Badge> : null}
      </div>

      <p className={styles.note}>{uk.cabinets.client.profilePhaseNote}</p>

      {user ? (
        <dl className={styles.dl}>
          <div className={styles.dlItem}>
            <dt>ID</dt>
            <dd className={styles.mono}>{user.id}</dd>
          </div>
          <div className={styles.dlItem}>
            <dt>{uk.cabinets.auth.emailLabel}</dt>
            <dd>{user.email}</dd>
          </div>
          {user.fullName ? (
            <div className={styles.dlItem}>
              <dt>{uk.cabinets.auth.fullNameLabel}</dt>
              <dd>{user.fullName}</dd>
            </div>
          ) : null}
          {user.phone ? (
            <div className={styles.dlItem}>
              <dt>{uk.hotel.contacts.phone}</dt>
              <dd>{user.phone}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}
    </div>
  );
}
