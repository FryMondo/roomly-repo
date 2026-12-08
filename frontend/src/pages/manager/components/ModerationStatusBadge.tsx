import { Badge } from '@/components/ui/Badge';
import { useLocale } from '@/context/LocaleContext';
import type { HotelModerationStatus } from '@/types';

export function ModerationStatusBadge({ status }: { status?: HotelModerationStatus }) {
  const { t } = useLocale();
  const resolved = status ?? 'approved';
  const tone =
    resolved === 'approved'
      ? 'success'
      : resolved === 'rejected'
        ? 'danger'
        : 'warning';

  return <Badge tone={tone}>{t.cabinets.manager.moderationStatuses[resolved]}</Badge>;
}
