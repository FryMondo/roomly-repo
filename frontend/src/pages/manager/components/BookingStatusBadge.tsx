import { Badge } from '@/components/ui/Badge';
import { useLocale } from '@/context/LocaleContext';
import type { BookingStatus } from '@/types';

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const { t } = useLocale();
  const tone =
    status === 'confirmed'
      ? 'success'
      : status === 'cancelled'
        ? 'danger'
        : 'warning';

  return <Badge tone={tone}>{t.booking.statuses[status]}</Badge>;
}
