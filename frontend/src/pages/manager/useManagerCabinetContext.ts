import { useCallback, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

export interface ManagerCabinetContextValue {
  effectiveManagerId: string;
  isAdminContext: boolean;
  basePath: string;
  buildPath: (subPath: string) => string;
}

export function useManagerCabinetContext(): ManagerCabinetContextValue {
  const { managerId } = useParams<{ managerId?: string }>();
  const { user } = useAuth();

  const isAdminContext = Boolean(managerId);
  const effectiveManagerId = managerId ?? user?.id ?? '';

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
    basePath,
    buildPath,
  };
}
