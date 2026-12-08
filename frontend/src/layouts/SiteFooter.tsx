import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import styles from './Layout.module.css';

export function SiteFooter() {
  const { t } = useLocale();
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <p className={styles.footerCopy}>
          {interpolate(t.common.footer.copyright, { year })}
        </p>
        <p className={styles.footerNote}>{t.common.footer.phaseNote}</p>
      </div>
    </footer>
  );
}
