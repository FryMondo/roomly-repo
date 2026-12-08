import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { getServices } from '@/services';
import {
  hasRequiredRole,
  type SignInInput,
  type SignUpInput,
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
  }, [refreshSession, settings.dataSource, settings.demoRole]);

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
