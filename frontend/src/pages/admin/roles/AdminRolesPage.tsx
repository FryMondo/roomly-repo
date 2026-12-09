import { Check, Minus } from 'lucide-react';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { getUserErrorMessage } from '@/api/apiError';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { ConfirmActionDialog } from '@/pages/manager/components/ConfirmActionDialog';
import { getServices } from '@/services';
import type { AdminRolesOverview, AdminUserListItem, UserRole } from '@/types';
import { RoleBadge } from '../components/RoleBadge';
import styles from '../AdminPages.module.css';

interface MatrixRow {
  key: keyof ReturnType<typeof useLocale>['t']['cabinets']['admin']['roles']['matrix']['capabilities'];
  client: boolean;
  hotelStaff: boolean;
  admin: boolean;
}

const MATRIX_ROWS: readonly MatrixRow[] = [
  { key: 'browseAndBook', client: true, hotelStaff: true, admin: true },
  { key: 'ownBookingsProfile', client: true, hotelStaff: true, admin: true },
  { key: 'manageAssignedHotels', client: false, hotelStaff: true, admin: true },
  { key: 'manageHotelBookings', client: false, hotelStaff: true, admin: true },
  { key: 'moderateHotels', client: false, hotelStaff: false, admin: true },
  { key: 'manageUsersRoles', client: false, hotelStaff: false, admin: true },
  { key: 'enterManagerContext', client: false, hotelStaff: false, admin: true },
];

export function AdminRolesPage() {
  const { user: currentUser } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();
  const matrixCaptionId = useId();

  const [overview, setOverview] = useState<AdminRolesOverview | null>(null);
  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('HOTEL_STAFF');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setErrorMessage(null);

    Promise.all([getServices().admin.getRolesOverview(), getServices().admin.listUsers()])
      .then(([rolesData, userList]) => {
        if (!cancelled) {
          setOverview(rolesData);
          setUsers(userList);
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
  }, [currentUser?.id, settings.dataSource, settings.delayMs, settings.scenario, reloadKey]);

  const selectedUserItem = users.find((item) => item.user.id === selectedUserId);

  const handleOpenConfirm = (event: FormEvent) => {
    event.preventDefault();
    if (!selectedUserId) return;
    setFeedbackNotice(null);
    setErrorMessage(null);
    setIsConfirmOpen(true);
  };

  const handleConfirmAssign = async () => {
    if (!selectedUserId) return;
    setIsBusy(true);
    setFeedbackNotice(null);
    setErrorMessage(null);
    try {
      const updated = await getServices().admin.updateUserRole(selectedUserId, selectedRole);
      setFeedbackNotice(
        interpolate(t.cabinets.admin.roles.quickAssign.successNotice, {
          name: updated.fullName || updated.email,
          role: t.common.roles[updated.role],
        }),
      );
      setIsConfirmOpen(false);
      setReloadKey((prev) => prev + 1);
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
      setIsConfirmOpen(false);
    } finally {
      setIsBusy(false);
    }
  };

  if (isLoading) return <LoadingState />;

  if (errorMessage && !overview) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  if (!overview) return null;

  const ar = t.cabinets.admin.roles;

  return (
    <div className={styles.panel}>
      <div>
        <h1 className={styles.title}>{t.cabinets.admin.pages.roles}</h1>
        <p className={styles.subtitle}>{ar.subtitle}</p>
      </div>

      <div className={styles.infoBanner} role="status">
        {ar.fixedNote}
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

      <div className={styles.rolesGrid}>
        {overview.roles.map((summary) => (
          <article key={summary.role} className={styles.roleCard}>
            <div className={styles.roleCardTop}>
              <div className={styles.roleCardHeader}>
                <RoleBadge role={summary.role} />
                <Badge tone="neutral">
                  {interpolate(ar.totalBadge, { count: summary.totalUsers })}
                </Badge>
              </div>
              <p className={styles.cardMeta}>
                {interpolate(ar.countsSummary, {
                  active: summary.activeUsers,
                  blocked: summary.blockedUsers,
                })}
              </p>
              <p className={styles.roleDescription}>{ar.descriptions[summary.role]}</p>
            </div>

            <div>
              <Link
                to={`/admin/users?role=${summary.role}`}
                className={styles.secondaryLink}
              >
                {ar.viewUsersWithRole}
              </Link>
            </div>
          </article>
        ))}
      </div>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{ar.matrix.title}</h2>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={matrixCaptionId}
          className={styles.tableWrapper}
        >
          <table className={styles.table}>
            <caption id={matrixCaptionId} className={styles.tableCaption}>
              {ar.matrix.caption}
            </caption>
            <thead>
              <tr>
                <th scope="col">{ar.matrix.capabilityCol}</th>
                <th scope="col">{t.common.roles.CLIENT}</th>
                <th scope="col">{t.common.roles.HOTEL_STAFF}</th>
                <th scope="col">{t.common.roles.ADMIN}</th>
              </tr>
            </thead>
            <tbody>
              {MATRIX_ROWS.map((row) => (
                <tr key={row.key}>
                  <th scope="row">{ar.matrix.capabilities[row.key]}</th>
                  <td data-label={t.common.roles.CLIENT}>
                    {row.client ? (
                      <span className={styles.matrixYes} aria-label={ar.matrix.allowedAria}>
                        <Check size={16} aria-hidden="true" />
                      </span>
                    ) : (
                      <span className={styles.matrixNo} aria-label={ar.matrix.deniedAria}>
                        <Minus size={16} aria-hidden="true" />
                      </span>
                    )}
                  </td>
                  <td data-label={t.common.roles.HOTEL_STAFF}>
                    {row.hotelStaff ? (
                      <span className={styles.matrixYes} aria-label={ar.matrix.allowedAria}>
                        <Check size={16} aria-hidden="true" />
                      </span>
                    ) : (
                      <span className={styles.matrixNo} aria-label={ar.matrix.deniedAria}>
                        <Minus size={16} aria-hidden="true" />
                      </span>
                    )}
                  </td>
                  <td data-label={t.common.roles.ADMIN}>
                    {row.admin ? (
                      <span className={styles.matrixYes} aria-label={ar.matrix.allowedAria}>
                        <Check size={16} aria-hidden="true" />
                      </span>
                    ) : (
                      <span className={styles.matrixNo} aria-label={ar.matrix.deniedAria}>
                        <Minus size={16} aria-hidden="true" />
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.subPanel}>
        <h2 className={styles.sectionTitle}>{ar.quickAssign.title}</h2>
        <p className={styles.subtitle}>{ar.quickAssign.subtitle}</p>
        <form className={styles.inlineAssignForm} onSubmit={handleOpenConfirm}>
          <label className={styles.inlineAssignField}>
            <span>{ar.quickAssign.userLabel}</span>
            <select
              value={selectedUserId}
              onChange={(event) => {
                const nextId = event.target.value;
                setSelectedUserId(nextId);
                const found = users.find((u) => u.user.id === nextId);
                if (found) setSelectedRole(found.user.role);
              }}
              className={styles.select}
            >
              <option value="">{ar.quickAssign.userPlaceholder}</option>
              {users.map(({ user }) => (
                <option key={user.id} value={user.id}>
                  {(user.fullName || user.email)} ({user.email}) — {t.common.roles[user.role]}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.inlineAssignField}>
            <span>{ar.quickAssign.roleLabel}</span>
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

          <Button
            type="submit"
            variant="primary"
            disabled={isBusy || !selectedUserId}
          >
            {isBusy ? ar.quickAssign.busyButton : ar.quickAssign.submitButton}
          </Button>
        </form>
      </section>

      <ConfirmActionDialog
        isOpen={isConfirmOpen}
        title={t.cabinets.admin.userDetails.roleControl.confirmTitle}
        message={interpolate(t.cabinets.admin.userDetails.roleControl.confirmMessage, {
          name:
            selectedUserItem?.user.fullName ||
            selectedUserItem?.user.email ||
            selectedUserId,
          role: t.common.roles[selectedRole],
        })}
        keepLabel={t.cabinets.admin.userDetails.roleControl.cancelButton}
        confirmLabel={
          isBusy ? ar.quickAssign.busyButton : t.cabinets.admin.userDetails.roleControl.confirmButton
        }
        confirmVariant="primary"
        isBusy={isBusy}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={() => void handleConfirmAssign()}
      />
    </div>
  );
}
