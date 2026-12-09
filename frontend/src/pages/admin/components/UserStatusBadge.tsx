import { Badge } from '@/components/ui/Badge';
import { useLocale } from '@/context/LocaleContext';

export function UserStatusBadge({ isBlocked }: { isBlocked?: boolean }) {
  const { t } = useLocale();
  const blocked = Boolean(isBlocked);

  return (
    <Badge tone={blocked ? 'danger' : 'success'}>
      {blocked
        ? t.cabinets.admin.userStatuses.blocked
        : t.cabinets.admin.userStatuses.active}
    </Badge>
  );
}
