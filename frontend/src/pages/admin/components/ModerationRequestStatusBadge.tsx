import { Badge } from '@/components/ui/Badge';
import { useLocale } from '@/context/LocaleContext';
import type { ModerationRequestStatus } from '@/types';

export function ModerationRequestStatusBadge({ status }: { status: ModerationRequestStatus }) {
  const { t } = useLocale();
  const tone =
    status === 'approved'
      ? 'success'
      : status === 'rejected'
        ? 'danger'
        : 'warning';

  return (
    <Badge tone={tone}>
      {t.cabinets.admin.moderationRequestStatuses[status]}
    </Badge>
  );
}
