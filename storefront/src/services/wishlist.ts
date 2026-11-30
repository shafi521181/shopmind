import {
  WISHLIST_GUEST_KEY,
  WISHLIST_USER_PREFIX,
  wishlistCollectionsEnabled,
} from "@/config/auth";
import { fixtureBrands, fixtureProducts } from "@/data/fixtures/catalog";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";
import type { Product } from "@/types/catalog";
import type {
  WishlistCollection,
  WishlistItem,
  WishlistItemView,
  WishlistSnapshot,
} from "@/types/wishlist";

type StoredWishlist = {
  items: WishlistItem[];
  collections: WishlistCollection[];
  /** price snapshot at add time for verified change detection */
  priceAtAdd: Record<string, number>;
};

function keyFor(userId?: string | null) {
  return userId ? `${WISHLIST_USER_PREFIX}${userId}` : WISHLIST_GUEST_KEY;
}

function empty(): StoredWishlist {
  return { items: [], collections: [], priceAtAdd: {} };
}

function readStore(userId?: string | null): StoredWishlist {
  if (typeof window === "undefined") return empty();
  try {
    const raw = localStorage.getItem(keyFor(userId));
    return raw ? (JSON.parse(raw) as StoredWishlist) : empty();
  } catch {
    return empty();
  }
}

function writeStore(userId: string | null | undefined, data: StoredWishlist) {
  localStorage.setItem(keyFor(userId), JSON.stringify(data));
}

function unavailableView(item: WishlistItem): WishlistItemView {
  return {
    ...item,
    title: "Unavailable product",
    slug: "",
    imageUrl: "/placeholders/product.svg",
    imageAlt: "Unavailable",
    price: { amount: 0, currency: "BDT" },
    availability: "out_of_stock",
    unavailable: true,
    priceChanged: false,
  };
}

function viewFromProduct(
  item: WishlistItem,
  product: Product,
  priceAtAdd?: number,
): WishlistItemView {
  const variant =
    product.variants.find((v) => v.id === item.variantId) ?? product.variants[0];
  const price = variant?.price ?? product.price;
  const priceChanged = typeof priceAtAdd === "number" && priceAtAdd !== price.amount;
  const brand =
    product.brandName ??
    fixtureBrands.find((b) => b.id === product.brandId)?.name;
  return {
    ...item,
    variantId: variant?.id ?? item.variantId,
    title: product.title,
    slug: product.slug,
    imageUrl: product.imageUrl,
    imageAlt: product.imageAlt,
    brand,
    price,
    compareAtPrice: variant?.compareAtPrice ?? product.compareAtPrice,
    availability: variant?.availability ?? product.availability,
    unavailable: (variant?.availability ?? product.availability) === "out_of_stock",
    priceChanged,
    previousPrice:
      priceChanged && priceAtAdd != null
        ? { amount: priceAtAdd, currency: price.currency }
        : undefined,
  };
}

/** Fixture-mode snapshot (local adapters / tests). */
export function getWishlistSnapshot(userId?: string | null): WishlistSnapshot {
  const store = readStore(userId);
  const items = store.items.map((item) => {
    const product = fixtureProducts.find((p) => p.id === item.productId);
    if (!product) return unavailableView(item);
    return viewFromProduct(item, product, store.priceAtAdd[item.id]);
  });

  return {
    source: "fixture",
    items,
    collections: wishlistCollectionsEnabled() ? store.collections : [],
  };
}

/**
 * Guest wishlist enrichment without fixture commerce data.
 * Missing / unpublished / deleted products render as unavailable.
 */
export async function hydrateGuestWishlistSnapshot(): Promise<WishlistSnapshot> {
  const store = readStore(null);
  if (!store.items.length) {
    return { source: "api", items: [], collections: [] };
  }

  if (checkoutFixturesEnabled()) {
    return getWishlistSnapshot(null);
  }

  const { liveGetProductById } = await import("@/services/live/catalog-api");
  const views: WishlistItemView[] = [];

  for (const item of store.items) {
    const numeric = Number(item.productId);
    if (!Number.isFinite(numeric) || numeric < 1) {
      views.push(unavailableView(item));
      continue;
    }
    try {
      const product = await liveGetProductById(item.productId);
      if (!product) {
        views.push(unavailableView(item));
        continue;
      }
      views.push(viewFromProduct(item, product, store.priceAtAdd[item.id]));
    } catch {
      views.push(unavailableView(item));
    }
  }

  return { source: "api", items: views, collections: [] };
}

export function toggleWishlistItem(
  productId: string,
  options?: { userId?: string | null; variantId?: string },
): { active: boolean; items: WishlistItem[] } {
  const store = readStore(options?.userId);
  const existing = store.items.find((i) => i.productId === productId);
  if (existing) {
    store.items = store.items.filter((i) => i.productId !== productId);
    delete store.priceAtAdd[existing.id];
    writeStore(options?.userId, store);
    return { active: false, items: store.items };
  }

  const product = fixtureProducts.find((p) => p.id === productId);
  const variant =
    product?.variants.find((v) => v.id === options?.variantId) ??
    product?.variants[0] ??
    (options?.variantId
      ? { id: options.variantId, price: { amount: 0, currency: "BDT" } }
      : undefined);
  const item: WishlistItem = {
    id: crypto.randomUUID(),
    productId,
    variantId: options?.variantId ?? variant?.id,
    addedAt: new Date().toISOString(),
  };
  store.items = [item, ...store.items.filter((i) => i.productId !== productId)];
  store.priceAtAdd[item.id] =
    (variant && "price" in variant ? variant.price.amount : undefined) ??
    product?.price.amount ??
    0;
  writeStore(options?.userId, store);
  return { active: true, items: store.items };
}

export function removeWishlistItem(itemId: string, userId?: string | null) {
  const store = readStore(userId);
  store.items = store.items.filter((i) => i.id !== itemId);
  delete store.priceAtAdd[itemId];
  writeStore(userId, store);
  return store.items;
}

export function isWishlisted(productId: string, userId?: string | null): boolean {
  return readStore(userId).items.some((i) => i.productId === productId);
}

export function readGuestWishlistItems(): Array<{ productId: string; variantId?: string }> {
  return readStore(null).items.map((i) => ({
    productId: i.productId,
    variantId: i.variantId,
  }));
}

export function clearGuestWishlist(): void {
  writeStore(null, empty());
}

/** Merge guest wishlist into authenticated local store; clears guest bag of dupes. */
export function syncGuestWishlistToUser(userId: string): WishlistSnapshot {
  const guest = readStore(null);
  const user = readStore(userId);
  const seen = new Set(user.items.map((i) => i.productId));
  for (const item of guest.items) {
    if (seen.has(item.productId)) continue;
    user.items.push(item);
    user.priceAtAdd[item.id] = guest.priceAtAdd[item.id] ?? 0;
    seen.add(item.productId);
  }
  writeStore(userId, user);
  writeStore(null, empty());
  return getWishlistSnapshot(userId);
}

let guestSyncInFlight: Promise<WishlistSnapshot> | null = null;

/**
 * Prefer API sync when Sanctum session exists; fall back to local merge.
 * Single-flight — concurrent login + provider sync share one request.
 */
export async function syncGuestWishlistAfterLogin(userId?: string): Promise<WishlistSnapshot> {
  if (guestSyncInFlight) return guestSyncInFlight;

  guestSyncInFlight = (async () => {
    const guestItems = readGuestWishlistItems();
    try {
      const { liveSyncWishlist, liveGetWishlist } = await import("@/services/live/wishlist-api");
      if (guestItems.length) {
        const synced = await liveSyncWishlist(guestItems);
        clearGuestWishlist();
        return synced;
      }
      return await liveGetWishlist();
    } catch {
      if (userId) return syncGuestWishlistToUser(userId);
      clearGuestWishlist();
      return getWishlistSnapshot(userId);
    } finally {
      guestSyncInFlight = null;
    }
  })();

  return guestSyncInFlight;
}

/** Test helper — reset single-flight lock between cases. */
export function resetGuestWishlistSyncLock(): void {
  guestSyncInFlight = null;
}

export function createWishlistCollection(userId: string, name: string) {
  if (!wishlistCollectionsEnabled()) return getWishlistSnapshot(userId);
  const store = readStore(userId);
  store.collections.push({ id: crypto.randomUUID(), name: name.trim() || "Collection" });
  writeStore(userId, store);
  return getWishlistSnapshot(userId);
}
