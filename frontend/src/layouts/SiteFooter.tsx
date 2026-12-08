import { interpolate, uk } from '@/i18n';
import styles from './Layout.module.css';

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <p className={styles.footerCopy}>
          {interpolate(uk.common.footer.copyright, { year })}
        </p>
        <p className={styles.footerNote}>{uk.common.footer.phaseNote}</p>
      </div>
    </footer>
  );
}
