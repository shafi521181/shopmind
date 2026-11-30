"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  guestShellState,
  type DisplayCurrencyCode,
  type LocaleCode,
  type ShellCounts,
  type ShellGuestState,
} from "@/types/shell";

type ShellContextValue = ShellGuestState & {
  setLocale: (locale: LocaleCode) => void;
  setCurrency: (currency: DisplayCurrencyCode) => void;
  setCounts: (counts: Partial<ShellCounts>) => void;
  setAuthenticated: (value: boolean) => void;
};

const ShellContext = createContext<ShellContextValue | null>(null);

export function ShellProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ShellGuestState>(() => guestShellState());

  const setLocale = useCallback((locale: LocaleCode) => {
    setState((prev) => ({ ...prev, locale }));
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale === "bn" ? "bn" : "en";
    }
  }, []);

  const setCurrency = useCallback((currency: DisplayCurrencyCode) => {
    setState((prev) => ({ ...prev, currency }));
  }, []);

  const setCounts = useCallback((counts: Partial<ShellCounts>) => {
    setState((prev) => ({
      ...prev,
      counts: { ...prev.counts, ...counts },
    }));
  }, []);

  const setAuthenticated = useCallback((value: boolean) => {
    setState((prev) => ({ ...prev, isAuthenticated: value }));
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      setLocale,
      setCurrency,
      setCounts,
      setAuthenticated,
    }),
    [state, setLocale, setCurrency, setCounts, setAuthenticated],
  );

  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

export function useShell(): ShellContextValue {
  const ctx = useContext(ShellContext);
  if (!ctx) {
    throw new Error("useShell must be used within ShellProvider");
  }
  return ctx;
}
