import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/states/EmptyState';
import { uk } from '@/i18n';

export function RoomsComparisonPage() {
  const { hotelId = '' } = useParams<{ hotelId: string }>();

  return (
    <EmptyState
      title={uk.rooms.comparison.title}
      description={uk.rooms.comparison.phaseNotice}
      action={
        <Link to={`/hotels/${hotelId}/rooms`}>
          {uk.rooms.comparison.backToRooms}
        </Link>
      }
    />
  );
}
