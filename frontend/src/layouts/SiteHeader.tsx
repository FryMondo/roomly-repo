import { Building2, LogOut, ShieldCheck, User as UserIcon } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { uk } from '@/i18n';
import styles from './Layout.module.css';

export function SiteHeader() {
  const { user, role, isAuthenticated, hasRole, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/hotels');
  };

  return (
    <header className={styles.header}>
      <a href="#main-content" className={styles.skipLink}>
        {uk.common.nav.skipToContent}
      </a>

      <div className={styles.headerInner}>
        <Link to="/hotels" className={styles.brand}>
          <span className={styles.brandMark} aria-hidden="true">
            <Building2 size={20} />
          </span>
          <span className={styles.brandText}>
            <strong>{uk.common.brand.name}</strong>
          </span>
        </Link>

        <nav className={styles.nav} aria-label="Головна навігація">
          <NavLink
            to="/hotels"
            className={({ isActive }) =>
              `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
            }
          >
            {uk.common.nav.catalog}
          </NavLink>

          {isAuthenticated && hasRole('CLIENT') ? (
            <NavLink
              to="/client/bookings"
              className={({ isActive }) =>
                `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
              }
            >
              {uk.common.nav.clientCabinet}
            </NavLink>
          ) : null}

          {isAuthenticated && hasRole('HOTEL_STAFF') ? (
            <NavLink
              to="/manager/dashboard"
              className={({ isActive }) =>
                `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
              }
            >
              {uk.common.nav.managerCabinet}
            </NavLink>
          ) : null}

          {isAuthenticated && hasRole('ADMIN') ? (
            <NavLink
              to="/admin/dashboard"
              className={({ isActive }) =>
                `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
              }
            >
              {uk.common.nav.adminCabinet}
            </NavLink>
          ) : null}
        </nav>

        <div className={styles.authArea}>
          {isAuthenticated && user ? (
            <>
              <Link to="/client/profile" className={styles.userChip}>
                <UserIcon size={15} aria-hidden="true" />
                <span className={styles.userEmail}>{user.fullName || user.email}</span>
                {role ? (
                  <Badge tone={role === 'ADMIN' ? 'info' : role === 'HOTEL_STAFF' ? 'warning' : 'brand'}>
                    <ShieldCheck size={12} aria-hidden="true" />
                    {role}
                  </Badge>
                ) : null}
              </Link>
              <button
                type="button"
                className={styles.logoutButton}
                onClick={() => void handleLogout()}
                aria-label={uk.common.nav.logout}
              >
                <LogOut size={16} aria-hidden="true" />
                <span className={styles.logoutLabel}>{uk.common.nav.logout}</span>
              </button>
            </>
          ) : (
            <div className={styles.authButtons}>
              <Link to="/login" className={styles.loginLink}>
                {uk.common.nav.signIn}
              </Link>
              <Link to="/register" className={styles.registerLink}>
                {uk.common.nav.signUp}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
