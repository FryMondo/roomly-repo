import { useCallback, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { findById, toPublicUser } from '@/services/mock/mockUsersStore';
import type { User } from '@/types';

export interface ManagerCabinetContextValue {
  effectiveManagerId: string;
  isAdminContext: boolean;
  managerUser: User | null;
  basePath: string;
  buildPath: (subPath: string) => string;
}

export function useManagerCabinetContext(): ManagerCabinetContextValue {
  const { managerId } = useParams<{ managerId?: string }>();
  const { user } = useAuth();
  const { settings } = useDevSettings();

  const isAdminContext = Boolean(managerId);
  const effectiveManagerId = managerId ?? user?.id ?? '';

  const managerUser = useMemo<User | null>(() => {
    if (!effectiveManagerId) return null;
    if (!isAdminContext) return user;
    if (settings.dataSource === 'mock') {
      const found = findById(effectiveManagerId);
      return found ? toPublicUser(found) : null;
    }
    return null;
  }, [effectiveManagerId, isAdminContext, settings.dataSource, user]);

  const basePath = useMemo(() => {
    if (isAdminContext && effectiveManagerId) {
      return `/admin/managers/${encodeURIComponent(effectiveManagerId)}/cabinet`;
    }
    return '/manager';
  }, [isAdminContext, effectiveManagerId]);

  const buildPath = useCallback(
    (subPath: string) => {
      const cleaned = subPath.replace(/^\/+/, '');
      return cleaned ? `${basePath}/${cleaned}` : basePath;
    },
    [basePath],
  );

  return {
    effectiveManagerId,
    isAdminContext,
    managerUser,
    basePath,
    buildPath,
  };
}
