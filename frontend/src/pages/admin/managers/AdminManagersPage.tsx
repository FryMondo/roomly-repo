import { ArrowRight, Building2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { getUserErrorMessage } from '@/api/apiError';
import { getAdminManagerCabinetPath } from '@/app/routes';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { ModerationStatusBadge } from '@/pages/manager/components/ModerationStatusBadge';
import { getServices } from '@/services';
import type { AdminHotelItem, AdminManagerItem } from '@/types';
import { formatPhoneDisplay } from '@/utils/phone';
import { UserStatusBadge } from '../components/UserStatusBadge';
import styles from '../AdminPages.module.css';

export function AdminManagersPage() {
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();

  const [managers, setManagers] = useState<AdminManagerItem[]>([]);
  const [allHotels, setAllHotels] = useState<AdminHotelItem[]>([]);
  const [selectedHotelByManager, setSelectedHotelByManager] = useState<Record<string, string>>({});
  const [busyManagerId, setBusyManagerId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setErrorMessage(null);

    Promise.all([getServices().admin.listManagers(), getServices().admin.listAllHotels()])
      .then(([managerList, hotelList]) => {
        if (!cancelled) {
          setManagers(managerList);
          setAllHotels(hotelList);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) setErrorMessage(getUserErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id, settings.dataSource, settings.delayMs, settings.scenario, reloadKey]);

  const handleAssignHotel = async (event: FormEvent, manager: AdminManagerItem) => {
    event.preventDefault();
    const hotelId = selectedHotelByManager[manager.user.id];
    if (!hotelId) return;

    setBusyManagerId(manager.user.id);
    setFeedbackNotice(null);
    setErrorMessage(null);

    try {
      const updatedHotel = await getServices().admin.assignHotelManager(hotelId, manager.user.id);
      setFeedbackNotice(
        interpolate(t.cabinets.admin.managers.assignHotel.successNotice, {
          hotel: updatedHotel.hotel.name,
          manager: manager.user.fullName || manager.user.email,
        }),
      );
      setSelectedHotelByManager((prev) => ({ ...prev, [manager.user.id]: '' }));
      setReloadKey((prev) => prev + 1);
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
    } finally {
      setBusyManagerId(null);
    }
  };

  if (isLoading) return <LoadingState />;

  if (errorMessage && managers.length === 0) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  const am = t.cabinets.admin.managers;

  return (
    <div className={styles.panel}>
      <div>
        <h1 className={styles.title}>{t.cabinets.admin.pages.managers}</h1>
        <p className={styles.subtitle}>{am.subtitle}</p>
      </div>

      {feedbackNotice ? (
        <div className={styles.successBanner} role="status">
          {feedbackNotice}
        </div>
      ) : null}

      {errorMessage ? (
        <div className={styles.dangerBanner} role="alert">
          {errorMessage}
        </div>
      ) : null}

      {managers.length === 0 ? (
        <EmptyState title={am.emptyTitle} description={am.emptyDescription} />
      ) : (
        <div className={styles.list}>
          {managers.map((manager) => {
            const displayName = manager.user.fullName || manager.user.email;
            const selectedHotelId = selectedHotelByManager[manager.user.id] ?? '';
            const isBusy = busyManagerId === manager.user.id;
            const isBlocked = Boolean(manager.user.isBlocked);

            return (
              <article key={manager.user.id} className={styles.subPanel}>
                <div className={styles.headerRow}>
                  <div>
                    <div className={styles.cardTitleRow}>
                      <h2 className={styles.cardTitle}>{displayName}</h2>
                      <UserStatusBadge isBlocked={manager.user.isBlocked} />
                    </div>
                    <p className={styles.cardMeta}>
                      {manager.user.email}
                      {manager.user.phone ? ` · ${formatPhoneDisplay(manager.user.phone)}` : ''}
                      {manager.user.telegram ? ` · ${manager.user.telegram}` : ''}
                    </p>
                    <p className={styles.cardMeta}>
                      {interpolate(am.hotelsCount, { count: manager.hotelsCount })} ·{' '}
                      {interpolate(am.activeBookingsCount, { count: manager.activeBookingsCount })}
                    </p>
                  </div>

                  <div className={styles.headerActions}>
                    <Link
                      to={`/admin/users/${manager.user.id}`}
                      className={styles.secondaryLink}
                    >
                      {am.openProfile}
                    </Link>
                    <Link
                      to={getAdminManagerCabinetPath(manager.user.id, 'dashboard')}
                      className={styles.primaryLink}
                    >
                      <span>{am.openCabinet}</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                {manager.hotels.length === 0 ? (
                  <p className={styles.subtitle}>{am.noHotels}</p>
                ) : (
                  <div className={styles.chipsRow}>
                    {manager.hotels.map((hotel) => (
                      <Link
                        key={hotel.id}
                        to={`/admin/hotels/${hotel.id}`}
                        className={styles.hotelChipLink}
                      >
                        <Building2 size={13} aria-hidden="true" />
                        <span>{hotel.name}</span>
                        <ModerationStatusBadge status={hotel.moderationStatus} />
                      </Link>
                    ))}
                  </div>
                )}

                {isBlocked ? (
                  <p className={styles.subtitle}>{am.assignHotel.blockedHint}</p>
                ) : allHotels.length > 0 ? (
                  <form
                    className={styles.inlineAssignForm}
                    onSubmit={(event) => void handleAssignHotel(event, manager)}
                  >
                    <label className={styles.inlineAssignField}>
                      <span>{am.assignHotel.label}</span>
                      <select
                        value={selectedHotelId}
                        onChange={(event) =>
                          setSelectedHotelByManager((prev) => ({
                            ...prev,
                            [manager.user.id]: event.target.value,
                          }))
                        }
                        className={styles.select}
                      >
                        <option value="">{am.assignHotel.placeholder}</option>
                        {allHotels.map((item) => {
                          const ownerNote = item.manager
                            ? interpolate(am.assignHotel.currentOwnerHint, {
                                manager: item.manager.fullName,
                              })
                            : am.assignHotel.unassignedHint;
                          return (
                            <option
                              key={item.hotel.id}
                              value={item.hotel.id}
                              disabled={item.hotel.managerId === manager.user.id}
                            >
                              {item.hotel.name} ({ownerNote})
                            </option>
                          );
                        })}
                      </select>
                    </label>
                    <Button
                      type="submit"
                      variant="secondary"
                      size="sm"
                      disabled={isBusy || !selectedHotelId}
                    >
                      {isBusy ? am.assignHotel.busyButton : am.assignHotel.submitButton}
                    </Button>
                  </form>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
