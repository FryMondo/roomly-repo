import { NavLink, Outlet } from 'react-router-dom';
import { DevToolbar } from '@/components/dev/DevToolbar';
import { Badge } from '@/components/ui/Badge';
import { uk } from '@/i18n';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import styles from './Layout.module.css';

export type CabinetSection = 'client' | 'manager' | 'admin';

interface NavItem {
  to: string;
  label: string;
}

const NAV_BY_SECTION: Record<CabinetSection, { title: string; badge?: string; items: NavItem[] }> = {
  client: {
    title: uk.cabinets.client.cabinetTitle,
    items: [
      { to: '/client/profile', label: uk.cabinets.client.nav.profile },
      { to: '/client/bookings', label: uk.cabinets.client.nav.bookings },
    ],
  },
  manager: {
    title: uk.cabinets.manager.cabinetTitle,
    badge: uk.cabinets.manager.roleBadge,
    items: [
      { to: '/manager/dashboard', label: uk.cabinets.manager.nav.dashboard },
      { to: '/manager/hotels', label: uk.cabinets.manager.nav.hotels },
      { to: '/manager/hotels/new', label: uk.cabinets.manager.nav.createHotel },
      { to: '/manager/bookings', label: uk.cabinets.manager.nav.bookings },
      { to: '/manager/guests', label: uk.cabinets.manager.nav.guests },
    ],
  },
  admin: {
    title: uk.cabinets.admin.cabinetTitle,
    badge: uk.cabinets.admin.roleBadge,
    items: [
      { to: '/admin/dashboard', label: uk.cabinets.admin.nav.dashboard },
      { to: '/admin/hotels', label: uk.cabinets.admin.nav.hotels },
      { to: '/admin/users', label: uk.cabinets.admin.nav.users },
      { to: '/admin/managers', label: uk.cabinets.admin.nav.managers },
      { to: '/admin/roles', label: uk.cabinets.admin.nav.roles },
      { to: '/admin/moderation', label: uk.cabinets.admin.nav.moderation },
      { to: '/admin/bookings', label: uk.cabinets.admin.nav.bookings },
    ],
  },
};

export function CabinetLayout({ section }: { section: CabinetSection }) {
  const config = NAV_BY_SECTION[section];

  return (
    <div className={styles.shell}>
      <SiteHeader />
      <main id="main-content" className={styles.main}>
        <div className={`${styles.container} ${styles.cabinetGrid}`}>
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
                  className={({ isActive }) =>
                    `${styles.sidebarLink} ${isActive ? styles.sidebarLinkActive : ''}`
                  }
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
      </main>
      <SiteFooter />
      <DevToolbar />
    </div>
  );
}
