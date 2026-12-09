import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useParams } from 'react-router-dom';
import { ROUTES, getAdminManagerCabinetPath } from '@/app/routes';
import { DevToolbar } from '@/components/dev/DevToolbar';
import { Badge } from '@/components/ui/Badge';
import { useLocale } from '@/context/LocaleContext';
import { getManagerDisplayName, getMockManagerById } from '@/data/mockManagers';
import { interpolate } from '@/i18n';
import { findById as findMockUserById } from '@/services/mock/mockUsersStore';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import styles from './Layout.module.css';

export type CabinetSection = 'client' | 'manager' | 'admin';

interface NavItem {
  to: string;
  label: string;
  match?: (pathname: string) => boolean;
}

interface CabinetLayoutProps {
  section: CabinetSection;
  adminManagerContext?: boolean;
}

export function CabinetLayout({ section, adminManagerContext = false }: CabinetLayoutProps) {
  const { locale, t } = useLocale();
  const { managerId } = useParams<{ managerId?: string }>();
  const { pathname } = useLocation();

  const isManagerContext = section === 'manager' && adminManagerContext && Boolean(managerId);
  const storeManager = isManagerContext && managerId ? findMockUserById(managerId) : undefined;
  const seedManager = isManagerContext ? getMockManagerById(managerId) : undefined;
  const managerDisplayName = isManagerContext
    ? storeManager
      ? locale === 'en' && seedManager && seedManager.fullName === storeManager.fullName
        ? seedManager.fullNameEn
        : storeManager.fullName?.trim() || storeManager.email
      : seedManager
        ? getManagerDisplayName(seedManager, locale)
        : interpolate(t.cabinets.manager.adminContext.unknownManager, {
            id: managerId ?? '',
          })
    : '';

  const managerLink = (subPath: string) =>
    isManagerContext && managerId
      ? getAdminManagerCabinetPath(managerId, subPath)
      : `/manager/${subPath}`;

  const hotelsBase = managerLink('hotels');
  const createHotelPath = managerLink('hotels/new');

  const navBySection: Record<CabinetSection, { title: string; badge?: string; items: NavItem[] }> = {
    client: {
      title: t.cabinets.client.cabinetTitle,
      items: [
        { to: '/client/profile', label: t.cabinets.client.nav.profile },
        { to: '/client/bookings', label: t.cabinets.client.nav.bookings },
      ],
    },
    manager: {
      title: t.cabinets.manager.cabinetTitle,
      badge: t.cabinets.manager.roleBadge,
      items: [
        { to: managerLink('dashboard'), label: t.cabinets.manager.nav.dashboard },
        {
          to: hotelsBase,
          label: t.cabinets.manager.nav.hotels,
          match: (currentPath) =>
            (currentPath === hotelsBase || currentPath.startsWith(`${hotelsBase}/`)) &&
            currentPath !== createHotelPath,
        },
        { to: createHotelPath, label: t.cabinets.manager.nav.createHotel },
        { to: managerLink('bookings'), label: t.cabinets.manager.nav.bookings },
        { to: managerLink('guests'), label: t.cabinets.manager.nav.guests },
      ],
    },
    admin: {
      title: t.cabinets.admin.cabinetTitle,
      badge: t.cabinets.admin.roleBadge,
      items: [
        { to: '/admin/dashboard', label: t.cabinets.admin.nav.dashboard },
        { to: '/admin/hotels', label: t.cabinets.admin.nav.hotels },
        { to: '/admin/users', label: t.cabinets.admin.nav.users },
        { to: '/admin/managers', label: t.cabinets.admin.nav.managers },
        { to: '/admin/roles', label: t.cabinets.admin.nav.roles },
        { to: '/admin/moderation', label: t.cabinets.admin.nav.moderation },
        { to: '/admin/bookings', label: t.cabinets.admin.nav.bookings },
      ],
    },
  };

  const config = navBySection[section];

  return (
    <div className={styles.shell}>
      <SiteHeader />
      <main id="main-content" className={styles.main}>
        <div className={styles.container}>
          {isManagerContext ? (
            <div className={styles.contextBanner} role="region" aria-label={managerDisplayName}>
              <div className={styles.contextBannerInfo}>
                <ShieldCheck size={18} className={styles.contextBannerIcon} aria-hidden="true" />
                <span>
                  {t.cabinets.manager.adminContext.bannerPrefix}{' '}
                  <strong>{managerDisplayName}</strong>
                </span>
              </div>
              <Link to={ROUTES.adminManagers} className={styles.contextBannerBack}>
                <ArrowLeft size={15} aria-hidden="true" />
                <span>{t.cabinets.manager.adminContext.backToManagers}</span>
              </Link>
            </div>
          ) : null}

          <div className={styles.cabinetGrid}>
            <aside className={styles.sidebar} aria-label={config.title}>
              <div className={styles.sidebarHeader}>
                <h2 className={styles.sidebarTitle}>{config.title}</h2>
                {config.badge ? <Badge tone="brand">{config.badge}</Badge> : null}
              </div>
              <nav className={styles.sidebarNav}>
                {config.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) => {
                      const active = item.match ? item.match(pathname) : isActive;
                      return `${styles.sidebarLink} ${active ? styles.sidebarLinkActive : ''}`;
                    }}
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            </aside>

            <section className={styles.cabinetContent}>
              <Outlet />
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
      <DevToolbar />
    </div>
  );
}
