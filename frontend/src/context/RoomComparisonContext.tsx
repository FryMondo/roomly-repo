import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export const ROOM_COMPARISON_STORAGE_KEY = 'roomly_room_comparison_v1';
export const MAX_COMPARED_ROOMS = 3;

type ComparisonMap = Record<string, string[]>;

function sanitizeRoomIds(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  const unique: string[] = [];
  for (const item of ids) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || unique.includes(trimmed)) continue;
    unique.push(trimmed);
    if (unique.length >= MAX_COMPARED_ROOMS) break;
  }
  return unique;
}

function readStoredComparisonMap(): ComparisonMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(ROOM_COMPARISON_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const result: ComparisonMap = {};
    for (const [hotelId, roomIds] of Object.entries(parsed as Record<string, unknown>)) {
      const cleanHotelId = hotelId.trim();
      if (!cleanHotelId) continue;
      const cleanRoomIds = sanitizeRoomIds(roomIds);
      if (cleanRoomIds.length > 0) {
        result[cleanHotelId] = cleanRoomIds;
      }
    }
    return result;
  } catch {
    return {};
  }
}

function writeStoredComparisonMap(map: ComparisonMap): void {
  if (typeof window === 'undefined') return;
  try {
    if (Object.keys(map).length === 0) {
      window.sessionStorage.removeItem(ROOM_COMPARISON_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(ROOM_COMPARISON_STORAGE_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export type ToggleComparisonResult = 'added' | 'removed' | 'limit_reached';

interface RoomComparisonContextValue {
  maxRooms: number;
  getSelectedRoomIds: (hotelId: string) => string[];
  isRoomSelected: (hotelId: string, roomId: string) => boolean;
  isLimitReached: (hotelId: string) => boolean;
  toggleRoom: (hotelId: string, roomId: string) => ToggleComparisonResult;
  addRoom: (hotelId: string, roomId: string) => boolean;
  removeRoom: (hotelId: string, roomId: string) => void;
  clearHotel: (hotelId: string) => void;
  setHotelRooms: (hotelId: string, roomIds: string[]) => void;
}

const RoomComparisonContext = createContext<RoomComparisonContextValue | null>(null);

const EMPTY_IDS: string[] = [];

export function RoomComparisonProvider({ children }: { children: ReactNode }) {
  const [byHotel, setByHotel] = useState<ComparisonMap>(readStoredComparisonMap);

  useEffect(() => {
    writeStoredComparisonMap(byHotel);
  }, [byHotel]);

  const getSelectedRoomIds = useCallback(
    (hotelId: string): string[] => {
      if (!hotelId) return EMPTY_IDS;
      return byHotel[hotelId] ?? EMPTY_IDS;
    },
    [byHotel],
  );

  const isRoomSelected = useCallback(
    (hotelId: string, roomId: string): boolean => {
      if (!hotelId || !roomId) return false;
      return (byHotel[hotelId] ?? EMPTY_IDS).includes(roomId);
    },
    [byHotel],
  );

  const isLimitReached = useCallback(
    (hotelId: string): boolean => {
      if (!hotelId) return false;
      return (byHotel[hotelId]?.length ?? 0) >= MAX_COMPARED_ROOMS;
    },
    [byHotel],
  );

  const addRoom = useCallback((hotelId: string, roomId: string): boolean => {
    if (!hotelId || !roomId) return false;
    let added = false;
    setByHotel((prev) => {
      const current = prev[hotelId] ?? [];
      if (current.includes(roomId)) {
        added = true;
        return prev;
      }
      if (current.length >= MAX_COMPARED_ROOMS) {
        return prev;
      }
      added = true;
      return {
        ...prev,
        [hotelId]: [...current, roomId],
      };
    });
    return added;
  }, []);

  const removeRoom = useCallback((hotelId: string, roomId: string): void => {
    if (!hotelId || !roomId) return;
    setByHotel((prev) => {
      const current = prev[hotelId];
      if (!current || !current.includes(roomId)) return prev;
      const next = current.filter((id) => id !== roomId);
      if (next.length === 0) {
        const { [hotelId]: _removed, ...rest } = prev;
        return rest;
      }
      return {
        ...prev,
        [hotelId]: next,
      };
    });
  }, []);

  const toggleRoom = useCallback((hotelId: string, roomId: string): ToggleComparisonResult => {
    if (!hotelId || !roomId) return 'limit_reached';
    let outcome: ToggleComparisonResult = 'limit_reached';
    setByHotel((prev) => {
      const current = prev[hotelId] ?? [];
      if (current.includes(roomId)) {
        outcome = 'removed';
        const next = current.filter((id) => id !== roomId);
        if (next.length === 0) {
          const { [hotelId]: _removed, ...rest } = prev;
          return rest;
        }
        return {
          ...prev,
          [hotelId]: next,
        };
      }
      if (current.length >= MAX_COMPARED_ROOMS) {
        outcome = 'limit_reached';
        return prev;
      }
      outcome = 'added';
      return {
        ...prev,
        [hotelId]: [...current, roomId],
      };
    });
    return outcome;
  }, []);

  const clearHotel = useCallback((hotelId: string): void => {
    if (!hotelId) return;
    setByHotel((prev) => {
      if (!(hotelId in prev)) return prev;
      const { [hotelId]: _removed, ...rest } = prev;
      return rest;
    });
  }, []);

  const setHotelRooms = useCallback((hotelId: string, roomIds: string[]): void => {
    if (!hotelId) return;
    const sanitized = sanitizeRoomIds(roomIds);
    setByHotel((prev) => {
      const current = prev[hotelId] ?? [];
      if (
        current.length === sanitized.length &&
        current.every((id, index) => id === sanitized[index])
      ) {
        return prev;
      }
      if (sanitized.length === 0) {
        if (!(hotelId in prev)) return prev;
        const { [hotelId]: _removed, ...rest } = prev;
        return rest;
      }
      return {
        ...prev,
        [hotelId]: sanitized,
      };
    });
  }, []);

  const value = useMemo<RoomComparisonContextValue>(
    () => ({
      maxRooms: MAX_COMPARED_ROOMS,
      getSelectedRoomIds,
      isRoomSelected,
      isLimitReached,
      toggleRoom,
      addRoom,
      removeRoom,
      clearHotel,
      setHotelRooms,
    }),
    [
      getSelectedRoomIds,
      isRoomSelected,
      isLimitReached,
      toggleRoom,
      addRoom,
      removeRoom,
      clearHotel,
      setHotelRooms,
    ],
  );

  return (
    <RoomComparisonContext.Provider value={value}>
      {children}
    </RoomComparisonContext.Provider>
  );
}

export function useRoomComparison(): RoomComparisonContextValue {
  const ctx = useContext(RoomComparisonContext);
  if (!ctx) {
    throw new Error('useRoomComparison must be used within RoomComparisonProvider');
  }
  return ctx;
}
