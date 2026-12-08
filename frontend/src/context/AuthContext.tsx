import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  getDevSettings,
  getServices,
  MOCK_SESSION_STORAGE_KEY,
  switchMockDemoRole,
} from '@/services';
import {
  hasRequiredRole,
  type DemoActorRole,
  type SignInInput,
  type SignUpInput,
  type UpdateProfileInput,
  type User,
  type UserRole,
} from '@/types';
import { useDevSettings } from './DevSettingsContext';

interface AuthContextValue {
  user: User | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  hasRole: (requiredRole: UserRole) => boolean;
  refreshSession: () => Promise<void>;
  signIn: (input: SignInInput) => Promise<User>;
  signUp: (input: SignUpInput) => Promise<User>;
  logout: () => Promise<void>;
  updateProfile: (input: UpdateProfileInput) => Promise<User>;
  switchDemoRole: (role: DemoActorRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { settings } = useDevSettings();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshSession = useCallback(async () => {
    setIsLoading(true);
    try {
      const me = await getServices().auth.getMe();
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession, settings.dataSource]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleStorage = (event: StorageEvent) => {
      if (getDevSettings().dataSource !== 'mock') return;
      if (event.key === null || event.key === MOCK_SESSION_STORAGE_KEY) {
        void refreshSession();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
    };
  }, [refreshSession]);

  const signIn = useCallback(async (input: SignInInput): Promise<User> => {
    const session = await getServices().auth.signIn(input);
    setUser(session.user);
    return session.user;
  }, []);

  const signUp = useCallback(async (input: SignUpInput): Promise<User> => {
    const session = await getServices().auth.signUp(input);
    setUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(async () => {
    await getServices().auth.logout();
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (input: UpdateProfileInput): Promise<User> => {
    const updated = await getServices().auth.updateProfile(input);
    setUser(updated);
    return updated;
  }, []);

  const switchDemoRole = useCallback(async (nextRole: DemoActorRole) => {
    if (getDevSettings().dataSource !== 'mock') return;
    const nextUser = switchMockDemoRole(nextRole);
    setUser(nextUser);
  }, []);

  const role = user?.role ?? null;

  const hasRole = useCallback(
    (requiredRole: UserRole) => hasRequiredRole(role, requiredRole),
    [role],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated: user !== null,
        isLoading,
        hasRole,
        refreshSession,
        signIn,
        signUp,
        logout,
        updateProfile,
        switchDemoRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
