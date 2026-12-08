import { Building2, LogOut, Moon, ShieldCheck, Sun, User as UserIcon } from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { useLocale } from '@/context/LocaleContext';
import { useTheme } from '@/context/ThemeContext';
import styles from './Layout.module.css';

export function SiteHeader() {
  const { user, role, isAuthenticated, hasRole, logout } = useAuth();
  const { locale, setLocale, t } = useLocale();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/hotels');
  };

  const isClientSection = location.pathname.startsWith('/client');
  const isManagerSection = location.pathname.startsWith('/manager');
  const isAdminSection = location.pathname.startsWith('/admin');
  const showRoleBadge = role === 'HOTEL_STAFF' || role === 'ADMIN';
  const themeLabel =
    theme === 'dark' ? t.common.theme.toggleToLight : t.common.theme.toggleToDark;

  return (
    <header className={styles.header}>
      <a href="#main-content" className={styles.skipLink}>
        {t.common.nav.skipToContent}
      </a>

      <div className={styles.headerInner}>
        <Link to="/hotels" className={styles.brand}>
          <span className={styles.brandMark} aria-hidden="true">
            <Building2 size={20} />
          </span>
          <span className={styles.brandText}>
            <strong>{t.common.brand.name}</strong>
          </span>
        </Link>

        <nav className={styles.nav} aria-label={t.common.nav.mainNavAria}>
          <NavLink
            to="/hotels"
            className={({ isActive }) =>
              `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
            }
          >
            {t.common.nav.catalog}
          </NavLink>

          {isAuthenticated && hasRole('CLIENT') ? (
            <NavLink
              to="/client/bookings"
              className={() =>
                `${styles.navLink} ${isClientSection ? styles.navLinkActive : ''}`
              }
            >
              {t.common.nav.clientCabinet}
            </NavLink>
          ) : null}

          {isAuthenticated && role === 'HOTEL_STAFF' ? (
            <NavLink
              to="/manager/dashboard"
              className={() =>
                `${styles.navLink} ${isManagerSection ? styles.navLinkActive : ''}`
              }
            >
              {t.common.nav.managerCabinet}
            </NavLink>
          ) : null}

          {isAuthenticated && hasRole('ADMIN') ? (
            <NavLink
              to="/admin/dashboard"
              className={() =>
                `${styles.navLink} ${isAdminSection ? styles.navLinkActive : ''}`
              }
            >
              {t.common.nav.adminCabinet}
            </NavLink>
          ) : null}
        </nav>

        <div className={styles.authArea}>
          <div className={styles.headerControls}>
            <div
              className={styles.localeSwitch}
              role="group"
              aria-label={t.common.locale.ariaLabel}
            >
              <button
                type="button"
                className={`${styles.localeButton} ${locale === 'uk' ? styles.localeButtonActive : ''}`}
                onClick={() => setLocale('uk')}
                aria-pressed={locale === 'uk'}
                aria-label={t.common.locale.switchToUk}
              >
                {t.common.locale.uk}
              </button>
              <button
                type="button"
                className={`${styles.localeButton} ${locale === 'en' ? styles.localeButtonActive : ''}`}
                onClick={() => setLocale('en')}
                aria-pressed={locale === 'en'}
                aria-label={t.common.locale.switchToEn}
              >
                {t.common.locale.en}
              </button>
            </div>

            <button
              type="button"
              className={styles.themeButton}
              onClick={toggleTheme}
              aria-label={themeLabel}
              title={themeLabel}
              aria-pressed={theme === 'dark'}
            >
              {theme === 'dark' ? (
                <Sun size={16} aria-hidden="true" />
              ) : (
                <Moon size={16} aria-hidden="true" />
              )}
            </button>
          </div>

          {isAuthenticated && user ? (
            <>
              <Link to="/client/profile" className={styles.userChip}>
                <UserIcon size={15} aria-hidden="true" />
                <span className={styles.userEmail}>{user.fullName || user.email}</span>
                {showRoleBadge ? (
                  <Badge tone={role === 'ADMIN' ? 'info' : 'warning'}>
                    <ShieldCheck size={12} aria-hidden="true" />
                    {role}
                  </Badge>
                ) : null}
              </Link>
              <button
                type="button"
                className={styles.logoutButton}
                onClick={() => void handleLogout()}
                aria-label={t.common.nav.logout}
              >
                <LogOut size={16} aria-hidden="true" />
                <span className={styles.logoutLabel}>{t.common.nav.logout}</span>
              </button>
            </>
          ) : (
            <div className={styles.authButtons}>
              <Link to="/login" className={styles.loginLink}>
                {t.common.nav.signIn}
              </Link>
              <Link to="/register" className={styles.registerLink}>
                {t.common.nav.signUp}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
