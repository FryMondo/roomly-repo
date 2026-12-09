import { Badge } from '@/components/ui/Badge';
import { useLocale } from '@/context/LocaleContext';
import type { UserRole } from '@/types';

export function RoleBadge({ role }: { role: UserRole }) {
  const { t } = useLocale();
  const tone =
    role === 'ADMIN' ? 'info' : role === 'HOTEL_STAFF' ? 'warning' : 'neutral';

  return <Badge tone={tone}>{t.common.roles[role]}</Badge>;
}
