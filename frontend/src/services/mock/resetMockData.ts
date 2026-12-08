import { mockBookingsStore } from './mockBookingsStore';
import { mockRatingsStore } from './mockRatingsStore';
import { resetUsersAndSession } from './mockUsersStore';

export function resetAllMockData(): void {
  resetUsersAndSession();
  mockBookingsStore.clear();
  mockRatingsStore.clear();
}
