import { useId, useRef } from 'react';
import { useNativeDialog } from '@/components/media/useNativeDialog';
import { Button } from '@/components/ui/Button';
import styles from '../ManagerPages.module.css';

interface ConfirmActionDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  keepLabel: string;
  confirmLabel: string;
  isBusy?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmActionDialog({
  isOpen,
  title,
  message,
  keepLabel,
  confirmLabel,
  isBusy = false,
  onClose,
  onConfirm,
}: ConfirmActionDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useNativeDialog(dialogRef, isOpen, onClose);

  return (
    <dialog
      ref={dialogRef}
      className={styles.confirmDialog}
      aria-labelledby={titleId}
      aria-describedby={descId}
    >
      <div className={styles.confirmDialogBody}>
        <h1 id={titleId} className={styles.confirmDialogTitle}>
          {title}
        </h1>
        <p id={descId} className={styles.confirmDialogMessage}>
          {message}
        </p>
        <div className={styles.confirmDialogActions}>
          <Button
            type="button"
            variant="secondary"
            disabled={isBusy}
            autoFocus
            onClick={onClose}
          >
            {keepLabel}
          </Button>
          <Button
            type="button"
            variant="danger"
            disabled={isBusy}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
