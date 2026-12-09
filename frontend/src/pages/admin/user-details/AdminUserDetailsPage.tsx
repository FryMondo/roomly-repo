import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { getAdminManagerCabinetPath, ROUTES } from '@/app/routes';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { BookingStatusBadge } from '@/pages/manager/components/BookingStatusBadge';
import { ConfirmActionDialog } from '@/pages/manager/components/ConfirmActionDialog';
import { ModerationStatusBadge } from '@/pages/manager/components/ModerationStatusBadge';
import { getServices } from '@/services';
import type { AdminUserDetails, UserRole } from '@/types';
import { formatNumber, formatRoomTitle } from '@/utils/formatters';
import { formatPhoneDisplay } from '@/utils/phone';
import { formatDateUk } from '@/utils/stayDates';
import { RoleBadge } from '../components/RoleBadge';
import { UserStatusBadge } from '../components/UserStatusBadge';
import styles from '../AdminPages.module.css';

export function AdminUserDetailsPage() {
  const { userId = '' } = useParams<{ userId: string }>();
  const { user: currentUser } = useAuth();
  const { settings } = useDevSettings();
  const { locale, t } = useLocale();

  const [details, setDetails] = useState<AdminUserDetails | null>(null);
  const [selectedRole, setSelectedRole] = useState<UserRole>('CLIENT');
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false);
  const [isBlockDialogOpen, setIsBlockDialogOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setNotFound(false);
    setErrorMessage(null);

    getServices()
      .admin.getUserById(userId)
      .then((res) => {
        if (!cancelled) {
          setDetails(res);
          setSelectedRole(res.user.role);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          if (isApiError(error) && error.status === 404) {
            setNotFound(true);
          } else {
            setErrorMessage(getUserErrorMessage(error));
          }
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId, currentUser?.id, settings.dataSource, settings.delayMs, settings.scenario, reloadKey]);

  const handleConfirmRoleChange = async () => {
    if (!details) return;
    setIsBusy(true);
    setFeedbackNotice(null);
    setErrorMessage(null);
    try {
      const updated = await getServices().admin.updateUserRole(details.user.id, selectedRole);
      setDetails((prev) => (prev ? { ...prev, user: updated } : prev));
      setFeedbackNotice(
        interpolate(t.cabinets.admin.userDetails.roleControl.updatedNotice, {
          role: t.common.roles[updated.role],
        }),
      );
      setIsRoleDialogOpen(false);
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
      setIsRoleDialogOpen(false);
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmBlockToggle = async () => {
    if (!details) return;
    const nextBlocked = !details.user.isBlocked;
    setIsBusy(true);
    setFeedbackNotice(null);
    setErrorMessage(null);
    try {
      const updated = await getServices().admin.toggleUserBlocked(details.user.id, nextBlocked);
      setDetails((prev) => (prev ? { ...prev, user: updated } : prev));
      const userName = updated.fullName || updated.email;
      setFeedbackNotice(
        interpolate(
          nextBlocked
            ? t.cabinets.admin.userDetails.blockControl.blockedNotice
            : t.cabinets.admin.userDetails.blockControl.unblockedNotice,
          { name: userName },
        ),
      );
      setIsBlockDialogOpen(false);
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
      setIsBlockDialogOpen(false);
    } finally {
      setIsBusy(false);
    }
  };

  if (isLoading) return <LoadingState />;

  if (notFound) {
    return (
      <EmptyState
        title={t.cabinets.admin.userDetails.notFoundTitle}
        description={t.cabinets.admin.userDetails.notFoundDescription}
        action={
          <Link to={ROUTES.adminUsers} className={styles.primaryLink}>
            {t.cabinets.admin.userDetails.backToUsers}
          </Link>
        }
      />
    );
  }

  if (errorMessage && !details) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  if (!details) return null;

  const { user, stats, assignedHotels, recentBookings } = details;
  const ud = t.cabinets.admin.userDetails;
  const isSelf = currentUser?.id === user.id;
  const displayName = user.fullName || user.email;

  return (
    <div className={styles.panel}>
      <Link to={ROUTES.adminUsers} className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden="true" />
        <span>{ud.backToUsers}</span>
      </Link>

      <div className={styles.headerRow}>
        <div>
          <div className={styles.cardTitleRow}>
            <h1 className={styles.title}>{displayName}</h1>
            <RoleBadge role={user.role} />
            <UserStatusBadge isBlocked={user.isBlocked} />
            {isSelf ? <Badge tone="brand">{t.cabinets.admin.users.youBadge}</Badge> : null}
          </div>
          <p className={styles.subtitle}>{user.email}</p>
        </div>

        {user.role === 'HOTEL_STAFF' ? (
          <Link
            to={getAdminManagerCabinetPath(user.id, 'dashboard')}
            className={styles.primaryLink}
          >
            <ShieldCheck size={15} aria-hidden="true" />
            <span>{ud.openManagerCabinet}</span>
          </Link>
        ) : null}
      </div>

      {isSelf ? (
        <div className={styles.infoBanner} role="status">
          {ud.selfGuardNotice}
        </div>
      ) : null}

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

      <dl className={styles.dl}>
        <div className={styles.dlItem}>
          <dt>{ud.fields.accountId}</dt>
          <dd className={styles.mono}>{user.id}</dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{ud.fields.email}</dt>
          <dd>{user.email}</dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{ud.fields.phone}</dt>
          <dd>{user.phone ? formatPhoneDisplay(user.phone) : ud.notProvided}</dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{ud.fields.telegram}</dt>
          <dd>{user.telegram || ud.notProvided}</dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{ud.fields.createdAt}</dt>
          <dd>{formatDateUk(user.createdAt.slice(0, 10))}</dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{ud.fields.updatedAt}</dt>
          <dd>{formatDateUk(user.updatedAt.slice(0, 10))}</dd>
        </div>
      </dl>

      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiHeader}>{ud.stats.bookingsTotal}</div>
          <div className={styles.kpiValue}>{formatNumber(stats.bookingsTotal, locale)}</div>
        </div>
        <div className={styles.kpiCard}>
          <div className={styles.kpiHeader}>{ud.stats.bookingsActive}</div>
          <div className={styles.kpiValue}>{formatNumber(stats.bookingsActive, locale)}</div>
        </div>
        <div className={styles.kpiCard}>
          <div className={styles.kpiHeader}>{ud.stats.bookingsCancelled}</div>
          <div className={styles.kpiValue}>{formatNumber(stats.bookingsCancelled, locale)}</div>
        </div>
        <div className={styles.kpiCard}>
          <div className={styles.kpiHeader}>{ud.stats.hotelsCount}</div>
          <div className={styles.kpiValue}>{formatNumber(stats.hotelsCount, locale)}</div>
        </div>
      </div>

      <div className={styles.controlGrid}>
        <section className={styles.subPanel}>
          <h2 className={styles.sectionTitle}>{ud.roleControl.title}</h2>
          <p className={styles.subtitle}>{ud.roleControl.description}</p>
          <label className={styles.filterField}>
            <span>{ud.roleControl.selectLabel}</span>
            <select
              value={selectedRole}
              onChange={(event) => setSelectedRole(event.target.value as UserRole)}
              className={styles.select}
            >
              <option value="CLIENT">{t.common.roles.CLIENT}</option>
              <option value="HOTEL_STAFF">{t.common.roles.HOTEL_STAFF}</option>
              <option value="ADMIN">{t.common.roles.ADMIN}</option>
            </select>
          </label>
          <div>
            <Button
              variant="primary"
              disabled={isBusy || selectedRole === user.role}
              onClick={() => setIsRoleDialogOpen(true)}
            >
              {isBusy ? ud.roleControl.savingButton : ud.roleControl.saveButton}
            </Button>
          </div>
        </section>

        <section className={styles.subPanel}>
          <h2 className={styles.sectionTitle}>{ud.blockControl.title}</h2>
          <p className={styles.subtitle}>
            {user.isBlocked ? ud.blockControl.blockedHint : ud.blockControl.activeHint}
          </p>
          <div>
            <Button
              variant={user.isBlocked ? 'primary' : 'danger'}
              disabled={isBusy}
              onClick={() => setIsBlockDialogOpen(true)}
            >
              {isBusy
                ? ud.blockControl.processingButton
                : user.isBlocked
                  ? ud.blockControl.unblockButton
                  : ud.blockControl.blockButton}
            </Button>
          </div>
        </section>
      </div>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          {interpolate(ud.assignedHotelsTitle, { count: assignedHotels.length })}
        </h2>
        {assignedHotels.length === 0 ? (
          <p className={styles.subtitle}>{ud.assignedHotelsEmpty}</p>
        ) : (
          <div className={styles.chipsRow}>
            {assignedHotels.map((hotel) => (
              <Link
                key={hotel.id}
                to={`/admin/hotels/${hotel.id}`}
                className={styles.hotelChipLink}
              >
                <span>{hotel.name}</span>
                <ModerationStatusBadge status={hotel.moderationStatus} />
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          {interpolate(ud.recentBookingsTitle, { count: recentBookings.length })}
        </h2>
        {recentBookings.length === 0 ? (
          <p className={styles.subtitle}>{ud.recentBookingsEmpty}</p>
        ) : (
          <div className={styles.list}>
            {recentBookings.map((booking) => (
              <article key={booking.id} className={styles.rowCard}>
                <div className={styles.rowMeta}>
                  <div className={styles.cardTitleRow}>
                    <span className={styles.mono}>
                      <strong>{booking.code}</strong>
                    </span>
                    <BookingStatusBadge status={booking.status} />
                  </div>
                  <p className={styles.cardMeta}>
                    {booking.hotelName} ·{' '}
                    {formatRoomTitle(booking.roomType, booking.roomNumber, locale)}
                  </p>
                  <p className={styles.cardMeta}>
                    {formatDateUk(booking.checkIn)} – {formatDateUk(booking.checkOut)} ·{' '}
                    <strong>
                      {formatNumber(booking.totalPrice, locale)} {t.common.currency.uah}
                    </strong>
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <ConfirmActionDialog
        isOpen={isRoleDialogOpen}
        title={ud.roleControl.confirmTitle}
        message={interpolate(ud.roleControl.confirmMessage, {
          name: displayName,
          role: t.common.roles[selectedRole],
        })}
        keepLabel={ud.roleControl.cancelButton}
        confirmLabel={
          isBusy ? ud.roleControl.savingButton : ud.roleControl.confirmButton
        }
        confirmVariant="primary"
        isBusy={isBusy}
        onClose={() => setIsRoleDialogOpen(false)}
        onConfirm={() => void handleConfirmRoleChange()}
      />

      <ConfirmActionDialog
        isOpen={isBlockDialogOpen}
        title={interpolate(
          user.isBlocked
            ? ud.blockControl.confirmUnblockTitle
            : ud.blockControl.confirmBlockTitle,
          { name: displayName },
        )}
        message={
          user.isBlocked
            ? ud.blockControl.confirmUnblockMessage
            : ud.blockControl.confirmBlockMessage
        }
        keepLabel={ud.blockControl.cancelButton}
        confirmLabel={
          isBusy
            ? ud.blockControl.processingButton
            : user.isBlocked
              ? ud.blockControl.confirmUnblockButton
              : ud.blockControl.confirmBlockButton
        }
        confirmVariant={user.isBlocked ? 'primary' : 'danger'}
        isBusy={isBusy}
        onClose={() => setIsBlockDialogOpen(false)}
        onConfirm={() => void handleConfirmBlockToggle()}
      />
    </div>
  );
}
