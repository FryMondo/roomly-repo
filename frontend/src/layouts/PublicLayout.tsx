import { Outlet } from 'react-router-dom';
import { DevToolbar } from '@/components/dev/DevToolbar';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import styles from './Layout.module.css';

export function PublicLayout() {
  return (
    <div className={styles.shell}>
      <SiteHeader />
      <main id="main-content" className={styles.main}>
        <div className={styles.container}>
          <Outlet />
        </div>
      </main>
      <SiteFooter />
      <DevToolbar />
    </div>
  );
}
