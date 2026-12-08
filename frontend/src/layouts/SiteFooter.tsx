import { Building2, Clock, Facebook, Github, Instagram, Mail, Phone, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import styles from './Layout.module.css';

export function SiteFooter() {
  const { isAuthenticated } = useAuth();
  const { t } = useLocale();
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={styles.footerContainer}>
        <div className={styles.footerGrid}>
          <div className={styles.footerBrandCol}>
            <Link to="/hotels" className={styles.footerBrand}>
              <span className={styles.brandMark} aria-hidden="true">
                <Building2 size={18} />
              </span>
              <span className={styles.brandText}>
                <strong>{t.common.brand.name}</strong>
              </span>
            </Link>
            <p className={styles.footerBrandDesc}>{t.common.footer.brandDescription}</p>
          </div>

          <div className={styles.footerCol}>
            <h2 className={styles.footerHeading}>{t.common.footer.navigationTitle}</h2>
            <nav aria-label={t.common.footer.navigationAria}>
              <ul className={styles.footerLinks}>
                <li>
                  <Link to="/hotels" className={styles.footerLink}>
                    {t.common.nav.catalog}
                  </Link>
                </li>
                <li>
                  <Link to="/client/bookings" className={styles.footerLink}>
                    {t.common.nav.myBookings}
                  </Link>
                </li>
                {isAuthenticated ? (
                  <li>
                    <Link to="/client/profile" className={styles.footerLink}>
                      {t.common.nav.profile}
                    </Link>
                  </li>
                ) : (
                  <>
                    <li>
                      <Link to="/login" className={styles.footerLink}>
                        {t.common.nav.signIn}
                      </Link>
                    </li>
                    <li>
                      <Link to="/register" className={styles.footerLink}>
                        {t.common.nav.signUp}
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </nav>
          </div>

          <div className={styles.footerCol}>
            <h2 className={styles.footerHeading}>{t.common.footer.supportTitle}</h2>
            <ul className={styles.footerContactList}>
              <li className={styles.footerContactItem}>
                <Mail size={15} aria-hidden="true" />
                <a href="mailto:support@roomly.ua" className={styles.footerLink}>
                  support@roomly.ua
                </a>
              </li>
              <li className={styles.footerContactItem}>
                <Phone size={15} aria-hidden="true" />
                <a href="tel:+380800300400" className={styles.footerLink}>
                  +380 800 300 400
                </a>
              </li>
              <li className={styles.footerContactItem}>
                <Clock size={15} aria-hidden="true" />
                <span>{t.common.footer.supportHours}</span>
              </li>
            </ul>
          </div>

          <div className={styles.footerCol}>
            <h2 className={styles.footerHeading}>{t.common.footer.socialTitle}</h2>
            <ul className={styles.footerSocialList} aria-label={t.common.footer.socialAria}>
              <li>
                <a
                  href="https://t.me/roomly_ua"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.footerSocialLink}
                >
                  <Send size={15} aria-hidden="true" />
                  <span>{t.common.footer.social.telegram}</span>
                </a>
              </li>
              <li>
                <a
                  href="https://instagram.com/roomly.ua"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.footerSocialLink}
                >
                  <Instagram size={15} aria-hidden="true" />
                  <span>{t.common.footer.social.instagram}</span>
                </a>
              </li>
              <li>
                <a
                  href="https://facebook.com/roomly.ua"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.footerSocialLink}
                >
                  <Facebook size={15} aria-hidden="true" />
                  <span>{t.common.footer.social.facebook}</span>
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/Pupsikkk/roomly"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.footerSocialLink}
                >
                  <Github size={15} aria-hidden="true" />
                  <span>{t.common.footer.social.github}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className={styles.footerBottom}>
          <p className={styles.footerCopy}>
            {interpolate(t.common.footer.copyright, { year })}
          </p>
          <p className={styles.footerNote}>{t.common.footer.taglineNote}</p>
        </div>
      </div>
    </footer>
  );
}
