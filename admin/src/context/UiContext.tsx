import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { ToastItem } from "@/components/ui/ToastViewport";

type Density = "comfortable" | "compact";

type UiContextValue = {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (v: boolean) => void;
  density: Density;
  setDensity: (d: Density) => void;
  commandOpen: boolean;
  setCommandOpen: (v: boolean) => void;
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
};

const UiContext = createContext<UiContextValue | null>(null);

const COLLAPSED_KEY = "shopmind.admin.nav.collapsed";

function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function UiProvider({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setCollapsedState] = useState(readCollapsed);
  const setSidebarCollapsed = useCallback((v: boolean) => {
    setCollapsedState(v);
    try {
      window.localStorage.setItem(COLLAPSED_KEY, v ? "1" : "0");
    } catch {
      /* storage unavailable (private mode) — state still applies for this tab */
    }
  }, []);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [density, setDensity] = useState<Density>("comfortable");
  const [commandOpen, setCommandOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const value = useMemo(
    () => ({
      sidebarCollapsed,
      toggleSidebar: () => setSidebarCollapsed(!sidebarCollapsed),
      setSidebarCollapsed,
      mobileNavOpen,
      setMobileNavOpen,
      density,
      setDensity,
      commandOpen,
      setCommandOpen,
      toasts,
      pushToast,
      dismissToast,
    }),
    [sidebarCollapsed, setSidebarCollapsed, mobileNavOpen, density, commandOpen, toasts, pushToast, dismissToast],
  );

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error("useUi must be used within UiProvider");
  return ctx;
}
