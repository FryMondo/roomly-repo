import { mockBookingsStore } from './mockBookingsStore';
import { mockHotelsStore } from './mockHotelsStore';
import { mockModerationStore } from './mockModerationStore';
import { mockRatingsStore } from './mockRatingsStore';
import { mockRoomsStore } from './mockRoomsStore';
import { resetUsersAndSession } from './mockUsersStore';

export function resetAllMockData(): void {
  resetUsersAndSession();
  mockBookingsStore.clear();
  mockRatingsStore.clear();
  mockHotelsStore.clear();
  mockRoomsStore.clear();
  mockModerationStore.clear();
}
