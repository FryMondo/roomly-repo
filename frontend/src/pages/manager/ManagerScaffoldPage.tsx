import { useParams } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { useLocale } from '@/context/LocaleContext';
import { MOCK_HOTELS } from '@/data/mockHotels';
import { getManagerDisplayName, getMockManagerById } from '@/data/mockManagers';
import type { Dictionary } from '@/i18n';
import styles from '../system/CabinetScaffold.module.css';

export type ManagerPageKey = keyof Dictionary['cabinets']['manager']['pages'];

export function ManagerScaffoldPage({ pageKey }: { pageKey: ManagerPageKey }) {
  const { user } = useAuth();
  const { locale, t } = useLocale();
  const { managerId } = useParams<{ managerId?: string }>();
  const contextManager = managerId ? getMockManagerById(managerId) : undefined;
  const title = t.cabinets.manager.pages[pageKey];

  const assignedHotelNames = contextManager
    ? contextManager.hotelIds
        .map((id) => MOCK_HOTELS.find((h) => h.id === id)?.name)
        .filter((name): name is string => Boolean(name))
    : [];

  return (
    <section className={styles.panel}>
      <div className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        <Badge tone="warning">{t.cabinets.manager.roleBadge}</Badge>
      </div>
      <p className={styles.description}>{t.cabinets.manager.phaseNote}</p>

      {contextManager ? (
        <div className={styles.contextMetaBox}>
          <div>
            <strong>{t.cabinets.manager.adminContext.managerContactLabel}:</strong>{' '}
            {getManagerDisplayName(contextManager, locale)} · {contextManager.email} ·{' '}
            {contextManager.phone}
          </div>
          {assignedHotelNames.length > 0 ? (
            <div>
              <strong>{t.cabinets.manager.adminContext.managedHotelsLabel}:</strong>{' '}
              {assignedHotelNames.join(', ')}
            </div>
          ) : null}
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
