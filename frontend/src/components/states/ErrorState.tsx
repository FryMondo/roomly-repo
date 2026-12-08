import { AlertTriangle } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { useLocale } from '@/context/LocaleContext';
import styles from './StateView.module.css';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  action?: ReactNode;
}

export function ErrorState({
  title,
  message,
  onRetry,
  action,
}: ErrorStateProps) {
  const { t } = useLocale();
  const resolvedTitle = title ?? t.common.states.errorTitle;

  return (
    <div className={`${styles.box} ${styles.errorBox}`} role="alert">
      <div className={styles.iconWrap} aria-hidden="true">
        <AlertTriangle className={`${styles.icon} ${styles.errorIcon}`} size={32} />
      </div>
      <h2 className={styles.title}>{resolvedTitle}</h2>
      <p className={styles.description}>{message}</p>
      {onRetry || action ? (
        <div className={styles.actions}>
          {onRetry ? (
            <Button variant="primary" onClick={onRetry}>
              {t.common.actions.retry}
            </Button>
          ) : null}
          {action}
        </div>
      ) : null}
    </div>
  );
}
