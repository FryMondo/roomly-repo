import { AlertTriangle } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { uk } from '@/i18n';
import styles from './StateView.module.css';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  action?: ReactNode;
}

export function ErrorState({
  title = uk.common.states.errorTitle,
  message,
  onRetry,
  action,
}: ErrorStateProps) {
  return (
    <div className={`${styles.box} ${styles.errorBox}`} role="alert">
      <div className={styles.iconWrap} aria-hidden="true">
        <AlertTriangle className={`${styles.icon} ${styles.errorIcon}`} size={32} />
      </div>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.description}>{message}</p>
      {onRetry || action ? (
        <div className={styles.actions}>
          {onRetry ? (
            <Button variant="primary" onClick={onRetry}>
              {uk.common.actions.retry}
            </Button>
          ) : null}
          {action}
        </div>
      ) : null}
    </div>
  );
}
