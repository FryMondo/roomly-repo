import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { LoadingState } from '@/components/states/LoadingState';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import type { UserRole } from '@/types';
import { ROUTES } from './routes';

interface ProtectedRouteProps {
  requiredRole: UserRole;
  /**
   * In Phase 1 mock mode, Booking -> Booking Success is testable for Guest.
   * When switched to API mode (or when allowMockGuest is false), session is required.
   */
  allowMockGuest?: boolean;
  children: ReactNode;
}

export function ProtectedRoute({
  requiredRole,
  allowMockGuest = false,
  children,
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, hasRole } = useAuth();
  const { settings } = useDevSettings();
  const location = useLocation();

  if (isLoading) {
    return <LoadingState />;
  }

  if (!isAuthenticated) {
    if (allowMockGuest && settings.dataSource === 'mock') {
      return <>{children}</>;
    }
    const returnTo = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`${ROUTES.login}?returnTo=${returnTo}`} replace />;
  }

  if (!hasRole(requiredRole)) {
    return <Navigate to={ROUTES.forbidden} replace />;
  }

  return <>{children}</>;
}
