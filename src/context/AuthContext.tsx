import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setInMemoryToken } from '../services/api';
import type { User } from '../types';

interface RegisterPayload {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

interface LoginPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAuthTransitioning: boolean;
  hasAdmin: boolean;
  requiresSetupCode: boolean;
  register: (payload: RegisterPayload) => Promise<void>;
  login: (payload: LoginPayload, deferRedirect?: boolean) => Promise<User>;
  completeAuthTransition: () => void;
  logout: () => Promise<void>;
  claimAdmin: (setupCode?: string) => Promise<User>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthTransitioning, setIsAuthTransitioning] = useState(false);
  const [hasAdmin, setHasAdmin] = useState(true);
  const [requiresSetupCode, setRequiresSetupCode] = useState(false);

  const refreshSession = useCallback(async () => {
    try {
      const res = await api.get<{
        authenticated: boolean;
        user: User | null;
        hasAdmin: boolean;
        requiresSetupCode: boolean;
      }>('/auth/session');
      setUser(res.data.authenticated ? res.data.user : null);
      setHasAdmin(res.data.hasAdmin);
      setRequiresSetupCode(res.data.requiresSetupCode);
    } catch {
      setUser(null);
      setInMemoryToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const register = useCallback(async (payload: RegisterPayload) => {
    await api.post('/auth/register', payload);
  }, []);

  const login = useCallback(async (payload: LoginPayload, deferRedirect = false) => {
    if (deferRedirect) {
      setIsAuthTransitioning(true);
    }
    try {
      const res = await api.post<{ user: User; token: string }>('/auth/login', payload);
      setInMemoryToken(res.data.token);
      setUser(res.data.user);
      try {
        const sessRes = await api.get<{ hasAdmin: boolean; requiresSetupCode: boolean }>('/auth/session');
        setHasAdmin(sessRes.data.hasAdmin);
        setRequiresSetupCode(sessRes.data.requiresSetupCode);
      } catch {
        // ignore
      }
      return res.data.user;
    } catch (err) {
      setIsAuthTransitioning(false);
      throw err;
    }
  }, []);

  const completeAuthTransition = useCallback(() => {
    setIsAuthTransitioning(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setIsAuthTransitioning(false);
      setInMemoryToken(null);
      setUser(null);
    }
  }, []);

  const claimAdmin = useCallback(async (setupCode?: string) => {
    const res = await api.post<{ user: User; token: string }>('/auth/claim-admin', { setupCode });
    setInMemoryToken(res.data.token);
    setUser(res.data.user);
    setHasAdmin(true);
    return res.data.user;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthTransitioning,
        hasAdmin,
        requiresSetupCode,
        register,
        login,
        completeAuthTransition,
        logout,
        claimAdmin,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
