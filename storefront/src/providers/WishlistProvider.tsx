"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";
import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/providers/AuthProvider";
import { useShell } from "@/providers/ShellProvider";
import {
  getWishlistSnapshot,
  hydrateGuestWishlistSnapshot,
  isWishlisted,
  removeWishlistItem,
  toggleWishlistItem,
  readGuestWishlistItems,
  syncGuestWishlistAfterLogin,
} from "@/services/wishlist";
import {
  liveAddWishlistItem,
  liveGetWishlist,
  liveRemoveWishlistItem,
  liveRemoveWishlistProduct,
} from "@/services/live/wishlist-api";
import type { WishlistSnapshot } from "@/types/wishlist";

type WishlistContextValue = {
  snapshot: WishlistSnapshot;
  hydrated: boolean;
  isSaved: (productId: string) => boolean;
  toggle: (productId: string, variantId?: string) => void;
  remove: (itemId: string) => void;
  refresh: () => void;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);

function useLiveWishlistApi(): boolean {
  return !checkoutFixturesEnabled();
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { setCounts } = useShell();
  const live = useLiveWishlistApi();
  const [snapshot, setSnapshot] = useState<WishlistSnapshot>({
    source: "fixture",
    items: [],
    collections: [],
  });
  const [hydrated, setHydrated] = useState(false);
  const [apiActive, setApiActive] = useState(false);
  const syncStarted = useRef(false);

  const applySnapshot = useCallback(
    (next: WishlistSnapshot) => {
      setSnapshot(next);
      setCounts({ wishlistItemCount: next.items.length });
    },
    [setCounts],
  );

  const refresh = useCallback(() => {
    void (async () => {
      if (!live) {
        const next = getWishlistSnapshot(user?.id);
        applySnapshot(next);
        setApiActive(false);
        return;
      }
      try {
        const next = await liveGetWishlist();
        applySnapshot(next);
        setApiActive(true);
      } catch (err) {
        // Guests (401) or offline — keep device-local wishlist (hydrated without fixtures).
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          setApiActive(false);
          applySnapshot(await hydrateGuestWishlistSnapshot());
          return;
        }
        setApiActive(false);
        applySnapshot(await hydrateGuestWishlistSnapshot());
      }
    })();
  }, [applySnapshot, live, user?.id]);

  useEffect(() => {
    refresh();
    setHydrated(true);
  }, [refresh]);

  useEffect(() => {
    const onRefresh = () => {
      syncStarted.current = false;
      refresh();
    };
    window.addEventListener("shopmind:wishlist-refresh", onRefresh);
    return () => window.removeEventListener("shopmind:wishlist-refresh", onRefresh);
  }, [refresh]);

  // Post-login merge: single-flight with AuthProvider/SignIn via syncGuestWishlistAfterLogin.
  useEffect(() => {
    if (!live || !apiActive) return;
    if (syncStarted.current) return;
    if (!readGuestWishlistItems().length) return;
    syncStarted.current = true;
    void syncGuestWishlistAfterLogin(user?.id)
      .then((next) => applySnapshot(next))
      .catch(() => {
        syncStarted.current = false;
      });
  }, [apiActive, applySnapshot, live, user?.id]);

  const toggle = useCallback(
    (productId: string, variantId?: string) => {
      void (async () => {
        if (live && apiActive) {
          try {
            const saved = snapshot.items.some((i) => i.productId === productId);
            const next = saved
              ? await liveRemoveWishlistProduct(productId)
              : await liveAddWishlistItem(productId, variantId);
            applySnapshot(next);
            return;
          } catch {
            // fall through to local guest store
          }
        }
        toggleWishlistItem(productId, { userId: null, variantId });
        applySnapshot(await hydrateGuestWishlistSnapshot());
      })();
    },
    [apiActive, applySnapshot, live, snapshot.items],
  );

  const remove = useCallback(
    (itemId: string) => {
      void (async () => {
        if (live && apiActive) {
          try {
            const next = await liveRemoveWishlistItem(itemId);
            applySnapshot(next);
            return;
          } catch {
            // fall through
          }
        }
        removeWishlistItem(itemId, null);
        applySnapshot(await hydrateGuestWishlistSnapshot());
      })();
    },
    [apiActive, applySnapshot, live],
  );

  const isSaved = useCallback(
    (productId: string) => {
      if (apiActive) {
        return snapshot.items.some((i) => i.productId === productId);
      }
      return isWishlisted(productId, null);
    },
    [apiActive, snapshot.items],
  );

  const value = useMemo(
    () => ({ snapshot, hydrated, isSaved, toggle, remove, refresh }),
    [snapshot, hydrated, isSaved, toggle, remove, refresh],
  );

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
}
