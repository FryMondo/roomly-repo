import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import { useLocale } from '@/context/LocaleContext';
import styles from './StateView.module.css';

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: EmptyStateProps) {
  const { t } = useLocale();
  const resolvedTitle = title ?? t.common.states.emptyTitle;

  return (
    <div className={styles.box}>
      <div className={styles.iconWrap} aria-hidden="true">
        {icon ?? <Inbox className={styles.icon} size={32} />}
      </div>
      <h2 className={styles.title}>{resolvedTitle}</h2>
      {description ? <p className={styles.description}>{description}</p> : null}
      {action ? <div className={styles.actions}>{action}</div> : null}
    </div>
  );
}
