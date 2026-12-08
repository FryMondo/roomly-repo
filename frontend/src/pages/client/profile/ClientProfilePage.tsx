import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { useLocale } from '@/context/LocaleContext';
import styles from '../ClientPages.module.css';

export function ClientProfilePage() {
  const { user } = useAuth();
  const { t } = useLocale();

  return (
    <div className={styles.panel}>
      <div className={styles.headerRow}>
        <h1 className={styles.title}>{t.cabinets.client.profileTitle}</h1>
        {user ? <Badge tone="brand">{t.common.roles[user.role]}</Badge> : null}
      </div>

      <p className={styles.note}>{t.cabinets.client.profilePhaseNote}</p>

      {user ? (
        <dl className={styles.dl}>
          <div className={styles.dlItem}>
            <dt>ID</dt>
            <dd className={styles.mono}>{user.id}</dd>
          </div>
          <div className={styles.dlItem}>
            <dt>{t.cabinets.auth.emailLabel}</dt>
            <dd>{user.email}</dd>
          </div>
          {user.fullName ? (
            <div className={styles.dlItem}>
              <dt>{t.cabinets.auth.fullNameLabel}</dt>
              <dd>{user.fullName}</dd>
            </div>
          ) : null}
          {user.phone ? (
            <div className={styles.dlItem}>
              <dt>{t.hotel.contacts.phone}</dt>
              <dd>{user.phone}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}
    </div>
  );
}
