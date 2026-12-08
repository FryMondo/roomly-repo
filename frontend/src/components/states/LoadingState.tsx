import { Loader2 } from 'lucide-react';
import { uk } from '@/i18n';
import styles from './StateView.module.css';

interface LoadingStateProps {
  title?: string;
  description?: string;
}

export function LoadingState({
  title = uk.common.states.loadingTitle,
  description = uk.common.states.loadingSubtitle,
}: LoadingStateProps) {
  return (
    <div className={styles.box} role="status" aria-live="polite">
      <Loader2 className={`${styles.icon} ${styles.spinner}`} size={32} aria-hidden="true" />
      <h2 className={styles.title}>{title}</h2>
      {description ? <p className={styles.description}>{description}</p> : null}
    </div>
  );
}
