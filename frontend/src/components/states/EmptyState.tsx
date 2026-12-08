import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import { uk } from '@/i18n';
import styles from './StateView.module.css';

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({
  title = uk.common.states.emptyTitle,
  description,
  icon,
  action,
}: EmptyStateProps) {
  return (
    <div className={styles.box}>
      <div className={styles.iconWrap} aria-hidden="true">
        {icon ?? <Inbox className={styles.icon} size={32} />}
      </div>
      <h2 className={styles.title}>{title}</h2>
      {description ? <p className={styles.description}>{description}</p> : null}
      {action ? <div className={styles.actions}>{action}</div> : null}
    </div>
  );
}
