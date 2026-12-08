import { Loader2 } from 'lucide-react';
import { useLocale } from '@/context/LocaleContext';
import styles from './StateView.module.css';

interface LoadingStateProps {
  title?: string;
  description?: string;
}

export function LoadingState({ title, description }: LoadingStateProps) {
  const { t } = useLocale();
  const resolvedTitle = title ?? t.common.states.loadingTitle;
  const resolvedDescription = description ?? t.common.states.loadingSubtitle;

  return (
    <div className={styles.box} role="status" aria-live="polite">
      <Loader2 className={`${styles.icon} ${styles.spinner}`} size={32} aria-hidden="true" />
      <h2 className={styles.title}>{resolvedTitle}</h2>
      {resolvedDescription ? <p className={styles.description}>{resolvedDescription}</p> : null}
    </div>
  );
}
