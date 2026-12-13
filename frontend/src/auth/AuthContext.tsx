import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useApi } from '../api/ApiContext';
import type { AuthResponse, User } from '../api/types';
import { SESSION_EXPIRED_EVENT, tokenStore } from './tokenStore';

interface AuthState {
  user: User | null;
  /** True until a stored session has been checked with the server. */
  restoring: boolean;
  /** A one-off message for the login page, e.g. after the session expired. */
  notice: string | null;
  login(email: string, password: string): Promise<void>;
  register(name: string, email: string, password: string): Promise<void>;
  logout(): void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const [user, setUser] = useState<User | null>(null);
  const [restoring, setRestoring] = useState(() => tokenStore.get() !== null);
  const [notice, setNotice] = useState<string | null>(null);

  // Restore a stored session once on start-up.
  useEffect(() => {
    if (!tokenStore.get()) return;
    let cancelled = false;
    api
      .me()
      .then(({ user: current }) => !cancelled && setUser(current))
      .catch(() => tokenStore.clear())
      .finally(() => !cancelled && setRestoring(false));
    return () => {
      cancelled = true;
    };
  }, [api]);

  // The API client announces rejected tokens; drop the session when it does.
  useEffect(() => {
    const onExpired = () => {
      tokenStore.clear();
      setUser(null);
      setNotice('Your session has expired. Please log in again.');
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  const startSession = useCallback(({ token, user: signedIn }: AuthResponse) => {
    tokenStore.set(token);
    setUser(signedIn);
    setNotice(null);
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user,
      restoring,
      notice,
      login: async (email, password) => startSession(await api.login({ email, password })),
      register: async (name, email, password) =>
        startSession(await api.register({ name, email, password })),
      logout: () => {
        tokenStore.clear();
        setUser(null);
      },
    }),
    [api, user, restoring, notice, startSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>');
  return auth;
}
