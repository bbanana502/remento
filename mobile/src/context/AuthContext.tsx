import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/ws';
import type { User } from '../api/types';

interface AuthValue {
  user: User | null;
  booting: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, nickname: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (u: User) => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export const DEMO_EMAIL = 'demo@remento.app';
export const DEMO_PASSWORD = 'remento1234';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    let alive = true;
    const off = api.onAuthLost(() => setUserState(null));
    (async () => {
      const token = await api.loadToken();
      api.connect();
      if (token) {
        try {
          const { user: u } = await api.request('auth.me', {});
          if (alive) setUserState(u);
        } catch {
          // 토큰 만료 또는 서버 미연결: 로그인 화면으로
        }
      }
      if (alive) setBooting(false);
    })();
    return () => {
      alive = false;
      off();
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.request('auth.login', { email, password });
    setUserState(res.user);
  }, []);

  const signup = useCallback(async (email: string, password: string, nickname: string) => {
    const res = await api.request('auth.signup', { email, password, nickname });
    setUserState(res.user);
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    setUserState(null);
  }, []);

  const value = useMemo<AuthValue>(
    () => ({ user, booting, login, signup, logout, setUser: setUserState }),
    [user, booting, login, signup, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}
