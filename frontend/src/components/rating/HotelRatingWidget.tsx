import { Star } from 'lucide-react';
import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { getUserErrorMessage } from '@/api/apiError';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { getServices } from '@/services';
import type { HotelRatingSummary } from '@/types';
import styles from './HotelRatingWidget.module.css';

interface HotelRatingWidgetProps {
  hotelId: string;
  onRated: (summary: HotelRatingSummary) => void;
}

const SCORES = [1, 2, 3, 4, 5] as const;

export function HotelRatingWidget({ hotelId, onRated }: HotelRatingWidgetProps) {
  const { user, isAuthenticated } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();

  const [myScore, setMyScore] = useState<number | null>(null);
  const [hoverScore, setHoverScore] = useState<number | null>(null);
  const [isLoadingScore, setIsLoadingScore] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setMyScore(null);
      setStatusMessage(null);
      setErrorMessage(null);
      return;
    }

    let cancelled = false;
    setIsLoadingScore(true);
    setErrorMessage(null);

    getServices()
      .hotels.getMyRating(hotelId)
      .then((score) => {
        if (!cancelled) {
          setMyScore(score);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMyScore(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingScore(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hotelId, isAuthenticated, user?.id, settings.dataSource]);

  const handleRate = async (score: number) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);
    const hadPrevious = myScore !== null;

    try {
      const summary = await getServices().hotels.rateHotel(hotelId, score);
      setMyScore(summary.myScore ?? score);
      setStatusMessage(hadPrevious ? t.hotel.rating.updated : t.hotel.rating.saved);
      onRated(summary);
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
    let targetIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      targetIndex = (index + 1) % SCORES.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      targetIndex = (index - 1 + SCORES.length) % SCORES.length;
    } else if (event.key === 'Home') {
      targetIndex = 0;
    } else if (event.key === 'End') {
      targetIndex = SCORES.length - 1;
    }

    if (targetIndex !== null) {
      event.preventDefault();
      buttonRefs.current[targetIndex]?.focus();
    }
  };

  const handleGroupBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setHoverScore(null);
    }
  };

  if (!isAuthenticated) {
    const loginUrl = `/login?returnTo=${encodeURIComponent(`/hotels/${hotelId}`)}`;
    return (
      <div className={styles.guestBox}>
        <p className={styles.guestHint}>{t.hotel.rating.guestHint}</p>
        <Link to={loginUrl} className={styles.signInLink}>
          {t.hotel.rating.signInToRate}
        </Link>
      </div>
    );
  }

  const activeScore = hoverScore ?? myScore ?? 0;

  return (
    <div className={styles.widget}>
      {isLoadingScore ? (
        <p className={styles.hint}>{t.hotel.rating.loading}</p>
      ) : (
        <>
          <div
            role="group"
            aria-label={t.hotel.rating.groupAria}
            className={styles.starsRow}
            onMouseLeave={() => setHoverScore(null)}
            onBlur={handleGroupBlur}
          >
            {SCORES.map((score, index) => {
              const filled = score <= activeScore;
              return (
                <button
                  key={score}
                  ref={(el) => {
                    buttonRefs.current[index] = el;
                  }}
                  type="button"
                  className={`${styles.starButton} ${filled ? styles.starButtonActive : ''}`}
                  aria-label={interpolate(t.hotel.rating.rateAria, { score })}
                  aria-pressed={myScore === score}
                  disabled={isSubmitting}
                  onMouseEnter={() => setHoverScore(score)}
                  onFocus={() => setHoverScore(score)}
                  onKeyDown={(event) => handleKeyDown(index, event)}
                  onClick={() => void handleRate(score)}
                >
                  <Star
                    size={26}
                    fill={filled ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          <p className={styles.hint}>
            {myScore !== null
              ? interpolate(t.hotel.rating.yourScore, { score: myScore })
              : t.hotel.rating.rateHint}
          </p>

          {statusMessage ? (
            <p className={styles.statusMessage} role="status" aria-live="polite">
              {statusMessage}
            </p>
          ) : null}

          {errorMessage ? (
            <p className={styles.errorMessage} role="alert">
              {errorMessage}
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
