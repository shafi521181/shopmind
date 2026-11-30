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
import { checkoutFixturesEnabled } from "@/lib/integration-mode";
import { useShell } from "@/providers/ShellProvider";
import {
  liveAddCartItem,
  liveApplyCoupon,
  liveClearCoupon,
  liveGetCart,
  liveRemoveCartItem,
  liveUpdateCartItem,
} from "@/services/live/cart-api";
import type { CartContract } from "@/types/contracts";

type LiveCartContextValue = {
  enabled: boolean;
  cart: CartContract | null;
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  pending: boolean;
  refresh: () => Promise<void>;
  addItem: (productVariantId: number, quantity: number) => Promise<CartContract>;
  updateItem: (itemId: number, quantity: number) => Promise<CartContract>;
  removeItem: (itemId: number) => Promise<CartContract>;
  applyCoupon: (code: string) => Promise<CartContract>;
  clearCoupon: () => Promise<CartContract>;
};

const LiveCartContext = createContext<LiveCartContextValue | null>(null);

function syncCount(cart: CartContract, setCounts: ReturnType<typeof useShell>["setCounts"]) {
  const count = (cart.items ?? []).reduce((sum, item) => sum + item.quantity, 0);
  setCounts({
    cartItemCount: count,
    cartSubtotalAmount: count ? cart.totals.subtotal_amount_minor / 100 : null,
  });
}

export function LiveCartProvider({ children }: { children: ReactNode }) {
  const enabled = !checkoutFixturesEnabled();
  const { setCounts } = useShell();
  const [cart, setCart] = useState<CartContract | null>(null);
  const [status, setStatus] = useState<LiveCartContextValue["status"]>(enabled ? "loading" : "idle");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const apply = useCallback(
    (next: CartContract) => {
      setCart(next);
      setStatus("ready");
      setError(null);
      syncCount(next, setCounts);
      return next;
    },
    [setCounts],
  );

  const refresh = useCallback(async () => {
    if (!enabled) return;
    setStatus((prev) => (prev === "ready" ? prev : "loading"));
    try {
      apply(await liveGetCart());
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Cart is unavailable.");
    }
  }, [apply, enabled]);

  useEffect(() => {
    if (!enabled) return;
    void refresh();
    const onRefresh = () => void refresh();
    window.addEventListener("shopmind:cart-refresh", onRefresh);
    return () => window.removeEventListener("shopmind:cart-refresh", onRefresh);
  }, [enabled, refresh]);

  useEffect(() => {
    const ready = !enabled || status === "ready" || status === "error";
    document.documentElement.setAttribute("data-shopmind-cart-ready", ready ? "1" : "0");
    return () => document.documentElement.removeAttribute("data-shopmind-cart-ready");
  }, [enabled, status]);

  const run = useCallback(
    async (task: () => Promise<CartContract>) => {
      setPending(true);
      try {
        return apply(await task());
      } finally {
        setPending(false);
      }
    },
    [apply],
  );

  const value = useMemo<LiveCartContextValue>(
    () => ({
      enabled,
      cart,
      status,
      error,
      pending,
      refresh,
      addItem: (productVariantId, quantity) => run(() => liveAddCartItem(productVariantId, quantity)),
      updateItem: (itemId, quantity) => run(() => liveUpdateCartItem(itemId, quantity)),
      removeItem: (itemId) => run(() => liveRemoveCartItem(itemId)),
      applyCoupon: (code) => run(() => liveApplyCoupon(code)),
      clearCoupon: () => run(() => liveClearCoupon()),
    }),
    [cart, enabled, error, pending, refresh, run, status],
  );

  return <LiveCartContext.Provider value={value}>{children}</LiveCartContext.Provider>;
}

export function useLiveCart(): LiveCartContextValue {
  const ctx = useContext(LiveCartContext);
  if (!ctx) throw new Error("useLiveCart must be used within LiveCartProvider");
  return ctx;
}
