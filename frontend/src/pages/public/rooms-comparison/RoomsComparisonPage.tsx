import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/states/EmptyState';
import { useLocale } from '@/context/LocaleContext';

export function RoomsComparisonPage() {
  const { hotelId = '' } = useParams<{ hotelId: string }>();
  const { t } = useLocale();

  return (
    <EmptyState
      title={t.rooms.comparison.title}
      description={t.rooms.comparison.phaseNotice}
      action={
        <Link to={`/hotels/${hotelId}/rooms`}>
          {t.rooms.comparison.backToRooms}
        </Link>
      }
    />
  );
}
