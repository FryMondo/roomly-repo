import { ArrowRight, Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getAdminManagerCabinetPath } from '@/app/routes';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { useLocale } from '@/context/LocaleContext';
import { MOCK_HOTELS } from '@/data/mockHotels';
import { getManagerDisplayName, MOCK_MANAGERS } from '@/data/mockManagers';
import { interpolate, type Dictionary } from '@/i18n';
import styles from '../system/CabinetScaffold.module.css';

export type AdminPageKey = keyof Dictionary['cabinets']['admin']['pages'];

export function AdminScaffoldPage({ pageKey }: { pageKey: AdminPageKey }) {
  const { user } = useAuth();
  const { locale, t } = useLocale();
  const title = t.cabinets.admin.pages[pageKey];

  return (
    <section className={styles.panel}>
      <div className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        <Badge tone="info">{t.cabinets.admin.roleBadge}</Badge>
      </div>
      <p className={styles.description}>
        {pageKey === 'managers' ? t.cabinets.admin.managers.subtitle : t.cabinets.admin.phaseNote}
      </p>

      {pageKey === 'managers' ? (
        <div className={styles.managersList}>
          {MOCK_MANAGERS.map((manager) => {
            const assignedHotels = manager.hotelIds
              .map((hotelId) => MOCK_HOTELS.find((h) => h.id === hotelId)?.name)
              .filter((name): name is string => Boolean(name));

            return (
              <article key={manager.id} className={styles.managerCard}>
                <div className={styles.managerInfo}>
                  <div className={styles.managerTitleRow}>
                    <h2 className={styles.managerName}>{getManagerDisplayName(manager, locale)}</h2>
                    <Badge tone="success">{t.cabinets.admin.managers.statusActive}</Badge>
                  </div>
                  <p className={styles.managerContacts}>
                    {manager.email} · {manager.phone}
                  </p>
                  <p className={styles.managerHotels}>
                    <Building2
                      size={14}
                      aria-hidden="true"
                      className={styles.managerHotelIcon}
                    />
                    <span>
                      {interpolate(t.cabinets.admin.managers.hotelsCount, {
                        count: manager.hotelIds.length,
                      })}
                      {assignedHotels.length > 0 ? ` — ${assignedHotels.join(', ')}` : ''}
                    </span>
                  </p>
                </div>

                <Link
                  to={getAdminManagerCabinetPath(manager.id, 'dashboard')}
                  className={styles.openCabinetLink}
                >
                  <span>{t.cabinets.admin.managers.openCabinet}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      ) : null}

      {user ? (
        <p className={styles.meta}>
          {t.common.roles[user.role]} · {user.email}
        </p>
      ) : null}
    </section>
  );
}
