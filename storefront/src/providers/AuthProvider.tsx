"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  getCurrentUser,
  getSession,
  isSessionExpired,
  loginWithEmail,
  logout as logoutSession,
  registerWithEmail,
  requestPasswordReset,
  resetPasswordWithToken,
} from "@/services/auth";
import { syncGuestWishlistAfterLogin } from "@/services/wishlist";
import { useShell } from "@/providers/ShellProvider";
import type { AuthResult, AuthUser, PasswordResetRequestResult } from "@/types/auth";

type AuthContextValue = {
  user: AuthUser | null;
  hydrated: boolean;
  sessionExpired: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<AuthResult>;
  logout: () => void;
  requestReset: (email: string) => Promise<PasswordResetRequestResult>;
  resetPassword: (input: {
    email: string;
    token: string;
    password: string;
  }) => Promise<AuthResult>;
  refresh: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { setAuthenticated } = useShell();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  const refresh = useCallback(() => {
    if (isSessionExpired()) {
      logoutSession();
      setUser(null);
      setAuthenticated(false);
      setSessionExpired(true);
      return;
    }
    const session = getSession();
    const next = getCurrentUser();
    setUser(next);
    setAuthenticated(Boolean(session && next));
    setSessionExpired(false);
  }, [setAuthenticated]);

  useEffect(() => {
    refresh();
    setHydrated(true);
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await loginWithEmail({ email, password });
      if (result.ok) {
        setUser(result.user);
        setAuthenticated(true);
        setSessionExpired(false);
        await syncGuestWishlistAfterLogin(result.user.id);
        const { liveMergeCart } = await import("@/services/live/cart-api");
        await liveMergeCart().catch(() => undefined);
        window.dispatchEvent(new Event("shopmind:cart-refresh"));
        window.dispatchEvent(new Event("shopmind:wishlist-refresh"));
      }
      return result;
    },
    [setAuthenticated],
  );

  const register = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      phone?: string;
    }) => {
      const result = await registerWithEmail(input);
      if (result.ok) {
        setUser(result.user);
        setAuthenticated(true);
        setSessionExpired(false);
        await syncGuestWishlistAfterLogin(result.user.id);
        const { liveMergeCart } = await import("@/services/live/cart-api");
        await liveMergeCart().catch(() => undefined);
        window.dispatchEvent(new Event("shopmind:cart-refresh"));
        window.dispatchEvent(new Event("shopmind:wishlist-refresh"));
      }
      return result;
    },
    [setAuthenticated],
  );

  const logout = useCallback(() => {
    logoutSession();
    setUser(null);
    setAuthenticated(false);
  }, [setAuthenticated]);

  const value = useMemo(
    () => ({
      user,
      hydrated,
      sessionExpired,
      login,
      register,
      logout,
      requestReset: requestPasswordReset,
      resetPassword: resetPasswordWithToken,
      refresh,
    }),
    [user, hydrated, sessionExpired, login, register, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
