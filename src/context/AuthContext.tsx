import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi, loadStoredToken, persistToken } from '@/lib/api';
import type { User } from '@/types/api';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    phone: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const hydrate = useCallback(async () => {
    const stored = await loadStoredToken();
    if (!stored) {
      setToken(null);
      setUser(null);
      setIsLoading(false);
      return;
    }
    setToken(stored);
    try {
      const me = await authApi.me();
      setUser(me);
    } catch {
      await persistToken(null);
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authApi.login({ email, password });
      await persistToken(res.token);
      setToken(res.token);
      setUser(res.user);
      await queryClient.invalidateQueries();
      return res.user;
    },
    [queryClient],
  );

  const register = useCallback(
    async (payload: { name: string; email: string; password: string; phone: string }) => {
      const res = await authApi.register(payload);
      await persistToken(res.token);
      setToken(res.token);
      setUser(res.user);
      await queryClient.invalidateQueries();
      return res.user;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    await persistToken(null);
    setToken(null);
    setUser(null);
    await queryClient.invalidateQueries();
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isLoading,
      login,
      register,
      logout,
      refreshUser: hydrate,
    }),
    [user, token, isLoading, login, register, logout, hydrate],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
