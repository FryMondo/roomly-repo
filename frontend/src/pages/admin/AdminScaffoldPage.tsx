import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { uk } from '@/i18n';
import styles from '../system/CabinetScaffold.module.css';

export function AdminScaffoldPage({ title }: { title: string }) {
  const { user } = useAuth();

  return (
    <section className={styles.panel}>
      <div className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        <Badge tone="info">{uk.cabinets.admin.roleBadge}</Badge>
      </div>
      <p className={styles.description}>{uk.cabinets.admin.phaseNote}</p>
      {user ? (
        <p className={styles.meta}>
          {uk.common.roles[user.role]} · {user.email}
        </p>
      ) : null}
    </section>
  );
}
