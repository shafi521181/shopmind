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
  CART_STORAGE_KEY,
  COMPARE_LIMIT,
  COMPARE_STORAGE_KEY,
  SAVED_FOR_LATER_KEY,
} from "@/config/commerce";
import type {
  CartActionResult,
  CartAddInput,
  CartLine,
} from "@/types/commerce-session";
import { useShell } from "@/providers/ShellProvider";
import { fixtureProducts } from "@/data/fixtures/catalog";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";

type CommerceContextValue = {
  cartLines: CartLine[];
  savedLines: CartLine[];
  compareIds: string[];
  compareLimit: number;
  hydrated: boolean;
  addToCart: (input: CartAddInput) => CartActionResult;
  /** False when the local cart cannot price this variant (e.g. live catalog products). */
  canAddToCart: (productId: string, variantId: string) => boolean;
  buyNowHref: (input: CartAddInput) => string | null;
  updateQuantity: (lineId: string, quantity: number) => CartActionResult;
  changeVariant: (lineId: string, variantId: string) => CartActionResult;
  removeFromCart: (lineId: string) => void;
  saveForLater: (lineId: string) => void;
  moveSavedToCart: (lineId: string) => CartActionResult;
  removeSaved: (lineId: string) => void;
  clearCart: () => void;
  toggleCompare: (productId: string) => { ok: boolean; message?: string };
  seedCompare: (productIds: string[]) => void;
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
  isCompared: (productId: string) => boolean;
};

const CommerceContext = createContext<CommerceContextValue | null>(null);

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function resolveVariant(productId: string, variantId: string) {
  const product = fixtureProducts.find((p) => p.id === productId);
  if (!product) return null;
  const variant = product.variants.find((v) => v.id === variantId);
  if (!variant) return null;
  return { product, variant };
}

function canAddToCart(productId: string, variantId: string): boolean {
  return resolveVariant(productId, variantId) !== null;
}

export function CommerceProvider({ children }: { children: ReactNode }) {
  const { setCounts } = useShell();
  const [cartLines, setCartLines] = useState<CartLine[]>([]);
  const [savedLines, setSavedLines] = useState<CartLine[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setCartLines(readJson<CartLine[]>(CART_STORAGE_KEY, []));
    setSavedLines(readJson<CartLine[]>(SAVED_FOR_LATER_KEY, []));
    setCompareIds(readJson<string[]>(COMPARE_STORAGE_KEY, []));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartLines));
    if (!checkoutFixturesEnabled()) return;
    const itemCount = cartLines.reduce((sum, line) => sum + line.quantity, 0);
    let subtotal = 0;
    for (const line of cartLines) {
      const resolved = resolveVariant(line.productId, line.variantId);
      if (resolved) subtotal += resolved.variant.price.amount * line.quantity;
    }
    setCounts({
      cartItemCount: itemCount,
      cartSubtotalAmount: itemCount ? subtotal : null,
    });
  }, [cartLines, hydrated, setCounts]);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(SAVED_FOR_LATER_KEY, JSON.stringify(savedLines));
  }, [savedLines, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareIds));
  }, [compareIds, hydrated]);

  const addToCart = useCallback((input: CartAddInput): CartActionResult => {
    // Live cart is authoritative when checkout fixtures are off — refuse dual writes.
    if (!checkoutFixturesEnabled()) {
      return {
        ok: false,
        code: "failed",
        message: "Use the live bag API for cart mutations in this session.",
      };
    }
    const resolved = resolveVariant(input.productId, input.variantId);
    if (!resolved) {
      return {
        ok: false,
        code: "missing_variant",
        message: "Select an available variant before adding to bag.",
      };
    }
    if (
      resolved.variant.availability === "out_of_stock" ||
      resolved.product.availability === "out_of_stock"
    ) {
      return {
        ok: false,
        code: "unavailable",
        message: "This variant is out of stock in the catalog fixture.",
      };
    }
    if (input.quantity < 1) {
      return {
        ok: false,
        code: "failed",
        message: "Quantity must be at least 1.",
      };
    }

    let nextLine: CartLine | null = null;
    setCartLines((prev) => {
      const existing = prev.find(
        (line) =>
          line.productId === input.productId &&
          line.variantId === input.variantId,
      );
      if (existing) {
        nextLine = {
          ...existing,
          quantity: Math.min(99, existing.quantity + input.quantity),
        };
        return prev.map((line) =>
          line.id === existing.id ? nextLine! : line,
        );
      }
      nextLine = {
        id: crypto.randomUUID(),
        productId: input.productId,
        variantId: input.variantId,
        quantity: input.quantity,
        addedAt: new Date().toISOString(),
      };
      return [...prev, nextLine];
    });

    return {
      ok: true,
      line: nextLine ?? {
        id: "pending",
        productId: input.productId,
        variantId: input.variantId,
        quantity: input.quantity,
        addedAt: new Date().toISOString(),
      },
    };
  }, []);

  const buyNowHref = useCallback(
    (input: CartAddInput): string | null => {
      const resolved = resolveVariant(input.productId, input.variantId);
      if (!resolved || resolved.variant.availability === "out_of_stock") {
        return null;
      }
      const result = addToCart(input);
      if (!result.ok) return null;
      return `/checkout?buy=${encodeURIComponent(input.variantId)}&qty=${input.quantity}`;
    },
    [addToCart],
  );

  const updateQuantity = useCallback(
    (lineId: string, quantity: number): CartActionResult => {
      if (quantity < 1) {
        return { ok: false, code: "failed", message: "Quantity must be at least 1." };
      }
      let found: CartLine | undefined;
      setCartLines((prev) =>
        prev.map((line) => {
          if (line.id !== lineId) return line;
          found = { ...line, quantity: Math.min(99, quantity) };
          return found;
        }),
      );
      if (!found) {
        return { ok: false, code: "failed", message: "Cart line not found." };
      }
      return { ok: true, line: found };
    },
    [],
  );

  const changeVariant = useCallback(
    (lineId: string, variantId: string): CartActionResult => {
      let result: CartActionResult = {
        ok: false,
        code: "failed",
        message: "Could not change variant.",
      };
      setCartLines((prev) => {
        const line = prev.find((l) => l.id === lineId);
        if (!line) {
          result = { ok: false, code: "failed", message: "Cart line not found." };
          return prev;
        }
        const resolved = resolveVariant(line.productId, variantId);
        if (!resolved) {
          result = {
            ok: false,
            code: "missing_variant",
            message: "Variant is missing.",
          };
          return prev;
        }
        if (resolved.variant.availability === "out_of_stock") {
          result = {
            ok: false,
            code: "unavailable",
            message: "That variant is out of stock.",
          };
          return prev;
        }
        const duplicate = prev.find(
          (l) =>
            l.id !== lineId &&
            l.productId === line.productId &&
            l.variantId === variantId,
        );
        if (duplicate) {
          const merged = {
            ...duplicate,
            quantity: Math.min(99, duplicate.quantity + line.quantity),
          };
          result = { ok: true, line: merged };
          return prev
            .filter((l) => l.id !== lineId)
            .map((l) => (l.id === duplicate.id ? merged : l));
        }
        const next = { ...line, variantId };
        result = { ok: true, line: next };
        return prev.map((l) => (l.id === lineId ? next : l));
      });
      return result;
    },
    [],
  );

  const removeFromCart = useCallback((lineId: string) => {
    setCartLines((prev) => prev.filter((line) => line.id !== lineId));
  }, []);

  const saveForLater = useCallback((lineId: string) => {
    setCartLines((prev) => {
      const line = prev.find((l) => l.id === lineId);
      if (line) {
        setSavedLines((saved) => {
          if (saved.some((s) => s.id === line.id)) return saved;
          return [...saved, line];
        });
      }
      return prev.filter((l) => l.id !== lineId);
    });
  }, []);

  const moveSavedToCart = useCallback(
    (lineId: string): CartActionResult => {
      const saved = savedLines.find((l) => l.id === lineId);
      if (!saved) {
        return { ok: false, code: "failed", message: "Saved item not found." };
      }
      const result = addToCart({
        productId: saved.productId,
        variantId: saved.variantId,
        quantity: saved.quantity,
      });
      if (result.ok) {
        setSavedLines((prev) => prev.filter((l) => l.id !== lineId));
      }
      return result;
    },
    [addToCart, savedLines],
  );

  const removeSaved = useCallback((lineId: string) => {
    setSavedLines((prev) => prev.filter((l) => l.id !== lineId));
  }, []);

  const clearCart = useCallback(() => setCartLines([]), []);

  const toggleCompare = useCallback((productId: string) => {
    let message: string | undefined;
    let ok = true;
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= COMPARE_LIMIT) {
        ok = false;
        message = `Compare limit is ${COMPARE_LIMIT}. Remove an item to add another.`;
        return prev;
      }
      return [...prev, productId];
    });
    return { ok, message };
  }, []);

  const seedCompare = useCallback((productIds: string[]) => {
    setCompareIds((prev) => {
      const next = [...prev];
      for (const id of productIds) {
        if (next.includes(id)) continue;
        if (next.length >= COMPARE_LIMIT) break;
        next.push(id);
      }
      return next;
    });
  }, []);

  const removeFromCompare = useCallback((productId: string) => {
    setCompareIds((prev) => prev.filter((id) => id !== productId));
  }, []);

  const clearCompare = useCallback(() => setCompareIds([]), []);

  const isCompared = useCallback(
    (productId: string) => compareIds.includes(productId),
    [compareIds],
  );

  const value = useMemo(
    () => ({
      cartLines,
      savedLines,
      compareIds,
      compareLimit: COMPARE_LIMIT,
      hydrated,
      addToCart,
      canAddToCart,
      buyNowHref,
      updateQuantity,
      changeVariant,
      removeFromCart,
      saveForLater,
      moveSavedToCart,
      removeSaved,
      clearCart,
      toggleCompare,
      seedCompare,
      removeFromCompare,
      clearCompare,
      isCompared,
    }),
    [
      cartLines,
      savedLines,
      compareIds,
      hydrated,
      addToCart,
      buyNowHref,
      updateQuantity,
      changeVariant,
      removeFromCart,
      saveForLater,
      moveSavedToCart,
      removeSaved,
      clearCart,
      toggleCompare,
      seedCompare,
      removeFromCompare,
      clearCompare,
      isCompared,
    ],
  );

  return (
    <CommerceContext.Provider value={value}>{children}</CommerceContext.Provider>
  );
}

export function useCommerce(): CommerceContextValue {
  const ctx = useContext(CommerceContext);
  if (!ctx) throw new Error("useCommerce must be used within CommerceProvider");
  return ctx;
}
