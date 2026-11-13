import { useCallback, useEffect, useState } from 'react';
import {
  clearToken,
  defaultRouteForRole,
  getToken,
  getUser,
  isAuthenticated,
  setStoredUser,
  setToken,
} from '@/lib/auth';
import { authApi } from '@/lib/api';
import type { LoginRequest, UserResponse } from '@/types/api';

/**
 * Simple auth hook. For now reads from localStorage and listens for a
 * cross-tab storage event. Replace with context when more components need
 * coordinated state (e.g., immediate updates after login without reload).
 */
export function useAuth() {
  const [token, setTokenState] = useState<string | null>(getToken());
  const [user, setUser] = useState<UserResponse | null>(getUser());

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'ggs.token' || e.key === 'ggs.user' || e.key === null) {
        setTokenState(getToken());
        setUser(getUser());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const login = useCallback(async (credentials: LoginRequest) => {
    const res = await authApi.login(credentials);
    setToken(res.token);
    setStoredUser(res.user);
    setTokenState(res.token);
    setUser(res.user);
    return res;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Server-side logout is best-effort; token is cleared regardless.
    }
    clearToken();
    setTokenState(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const me = await authApi.me();
    setStoredUser(me);
    setUser(me);
    return me;
  }, []);

  return {
    token,
    user,
    isAuthenticated: isAuthenticated(),
    login,
    logout,
    refreshUser,
    defaultRouteForRole,
  };
}
