import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import type { MediaImage } from '@/types';
import { FallbackImage } from './FallbackImage';
import { useNativeDialog } from './useNativeDialog';
import styles from './ImageLightbox.module.css';

interface ImageLightboxProps {
  images: MediaImage[];
  initialIndex: number;
  isOpen: boolean;
  onClose: () => void;
}

export function ImageLightbox({
  images,
  initialIndex,
  isOpen,
  onClose,
}: ImageLightboxProps) {
  const { t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  useEffect(() => {
    if (isOpen) {
      const clamped = Math.max(0, Math.min(initialIndex, Math.max(0, images.length - 1)));
      setCurrentIndex(clamped);
    }
  }, [isOpen, initialIndex, images.length]);

  useNativeDialog(dialogRef, isOpen && images.length > 0, onClose);

  useEffect(() => {
    if (!isOpen || images.length < 2) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setCurrentIndex((prev) => (prev + 1) % images.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, images.length]);

  const currentImage = images[currentIndex];
  const hasMultiple = images.length > 1;

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className={styles.frame}>
        <header className={styles.header}>
          <h1 id={titleId} className={styles.title}>
            {t.hotel.gallery.lightboxTitle}
          </h1>
          <div className={styles.headerActions}>
            {images.length > 0 ? (
              <span className={styles.counter} aria-live="polite">
                {interpolate(t.hotel.gallery.counter, {
                  current: currentIndex + 1,
                  total: images.length,
                })}
              </span>
            ) : null}
            <button
              type="button"
              className={styles.closeButton}
              onClick={onClose}
              aria-label={t.common.actions.close}
              autoFocus
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className={styles.stage}>
          {hasMultiple ? (
            <button
              type="button"
              className={`${styles.navButton} ${styles.prevButton}`}
              onClick={() =>
                setCurrentIndex((prev) => (prev - 1 + images.length) % images.length)
              }
              aria-label={t.common.actions.prevPhoto}
            >
              <ChevronLeft size={24} aria-hidden="true" />
            </button>
          ) : null}

          {currentImage ? (
            <FallbackImage
              src={currentImage.url}
              alt={currentImage.alt}
              className={styles.image}
            />
          ) : null}

          {hasMultiple ? (
            <button
              type="button"
              className={`${styles.navButton} ${styles.nextButton}`}
              onClick={() => setCurrentIndex((prev) => (prev + 1) % images.length)}
              aria-label={t.common.actions.nextPhoto}
            >
              <ChevronRight size={24} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {currentImage?.alt ? <p className={styles.caption}>{currentImage.alt}</p> : null}
      </div>
    </dialog>
  );
}
