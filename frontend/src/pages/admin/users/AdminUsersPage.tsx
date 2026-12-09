import { useEffect, useId, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getUserErrorMessage } from '@/api/apiError';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { getServices } from '@/services';
import type { AdminUserListItem, UserRole } from '@/types';
import { formatPhoneDisplay } from '@/utils/phone';
import { RoleBadge } from '../components/RoleBadge';
import { UserStatusBadge } from '../components/UserStatusBadge';
import styles from '../AdminPages.module.css';

type RoleFilter = 'all' | UserRole;
type StatusFilter = 'all' | 'active' | 'blocked';

function parseRoleParam(raw: string | null): RoleFilter {
  if (raw === 'CLIENT' || raw === 'HOTEL_STAFF' || raw === 'ADMIN') return raw;
  return 'all';
}

function parseStatusParam(raw: string | null): StatusFilter {
  if (raw === 'active' || raw === 'blocked') return raw;
  return 'all';
}

export function AdminUsersPage() {
  const [searchParams] = useSearchParams();
  const { user: currentUser } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();
  const captionId = useId();

  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>(() =>
    parseRoleParam(searchParams.get('role')),
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() =>
    parseStatusParam(searchParams.get('status')),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setErrorMessage(null);

    getServices()
      .admin.listUsers()
      .then((list) => {
        if (!cancelled) setUsers(list);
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

  const filteredUsers = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return users.filter(({ user }) => {
      if (roleFilter !== 'all' && user.role !== roleFilter) return false;
      if (statusFilter === 'active' && user.isBlocked) return false;
      if (statusFilter === 'blocked' && !user.isBlocked) return false;
      if (needle) {
        const haystack = [
          user.fullName ?? '',
          user.email,
          user.phone ?? '',
          user.telegram ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  if (isLoading) return <LoadingState />;

  if (errorMessage) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  const au = t.cabinets.admin.users;

  return (
    <div className={styles.panel}>
      <div>
        <h1 className={styles.title}>{t.cabinets.admin.pages.users}</h1>
        <p className={styles.subtitle}>{au.subtitle}</p>
      </div>

      {users.length > 0 ? (
        <search className={styles.filterBar}>
          <label className={styles.filterField}>
            <span>{au.filters.searchLabel}</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={au.filters.searchPlaceholder}
              className={styles.input}
            />
          </label>

          <label className={styles.filterField}>
            <span>{au.filters.roleLabel}</span>
            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as RoleFilter)}
              className={styles.select}
            >
              <option value="all">{au.filters.allRoles}</option>
              <option value="CLIENT">{t.common.roles.CLIENT}</option>
              <option value="HOTEL_STAFF">{t.common.roles.HOTEL_STAFF}</option>
              <option value="ADMIN">{t.common.roles.ADMIN}</option>
            </select>
          </label>

          <label className={styles.filterField}>
            <span>{au.filters.statusLabel}</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              className={styles.select}
            >
              <option value="all">{au.filters.allStatuses}</option>
              <option value="active">{t.cabinets.admin.userStatuses.active}</option>
              <option value="blocked">{t.cabinets.admin.userStatuses.blocked}</option>
            </select>
          </label>
        </search>
      ) : null}

      {users.length === 0 ? (
        <EmptyState title={au.emptyTitle} description={au.emptyDescription} />
      ) : filteredUsers.length === 0 ? (
        <EmptyState title={au.emptyFilteredTitle} description={au.emptyFilteredDescription} />
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={captionId}
          className={styles.tableWrapper}
        >
          <table className={styles.table}>
            <caption id={captionId} className={styles.tableCaption}>
              {au.tableCaption}
            </caption>
            <thead>
              <tr>
                <th scope="col">{au.columns.user}</th>
                <th scope="col">{au.columns.contacts}</th>
                <th scope="col">{au.columns.role}</th>
                <th scope="col">{au.columns.status}</th>
                <th scope="col">{au.columns.activity}</th>
                <th scope="col">{au.columns.actions}</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map(({ user, bookingsCount, hotelsCount }) => {
                const isSelf = currentUser?.id === user.id;
                return (
                  <tr key={user.id}>
                    <th scope="row">
                      <div className={styles.cardTitleRow}>
                        <span>{user.fullName || user.email}</span>
                        {isSelf ? <Badge tone="brand">{au.youBadge}</Badge> : null}
                      </div>
                    </th>
                    <td data-label={au.columns.contacts}>
                      <div className={styles.cellStack}>
                        <span>{user.email}</span>
                        <span className={styles.cellSub}>
                          {user.phone ? formatPhoneDisplay(user.phone) : au.notProvided}
                          {user.telegram ? ` · ${user.telegram}` : ''}
                        </span>
                      </div>
                    </td>
                    <td data-label={au.columns.role}>
                      <RoleBadge role={user.role} />
                    </td>
                    <td data-label={au.columns.status}>
                      <UserStatusBadge isBlocked={user.isBlocked} />
                    </td>
                    <td data-label={au.columns.activity}>
                      <div className={styles.cellStack}>
                        <span>{interpolate(au.bookingsCount, { count: bookingsCount })}</span>
                        {user.role === 'HOTEL_STAFF' || hotelsCount > 0 ? (
                          <span className={styles.cellSub}>
                            {interpolate(au.hotelsCount, { count: hotelsCount })}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td data-label={au.columns.actions}>
                      <Link to={`/admin/users/${user.id}`} className={styles.secondaryLink}>
                        {au.openProfile}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
