import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const liveGetProductById = vi.fn();
const liveSyncWishlist = vi.fn();
const liveGetWishlist = vi.fn();

vi.mock("@/services/live/catalog-api", () => ({
  liveGetProductById: (...args: unknown[]) => liveGetProductById(...args),
}));

vi.mock("@/services/live/wishlist-api", () => ({
  liveSyncWishlist: (...args: unknown[]) => liveSyncWishlist(...args),
  liveGetWishlist: (...args: unknown[]) => liveGetWishlist(...args),
}));

vi.mock("@/lib/integration-mode", () => ({
  checkoutFixturesEnabled: () => false,
}));

import {
  clearGuestWishlist,
  hydrateGuestWishlistSnapshot,
  readGuestWishlistItems,
  resetGuestWishlistSyncLock,
  syncGuestWishlistAfterLogin,
  toggleWishlistItem,
} from "./wishlist";

beforeEach(() => {
  localStorage.clear();
  resetGuestWishlistSyncLock();
  liveGetProductById.mockReset();
  liveSyncWishlist.mockReset();
  liveGetWishlist.mockReset();
});

afterEach(() => {
  resetGuestWishlistSyncLock();
});

describe("ACCOUNT-FINAL guest wishlist hydration", () => {
  it("marks missing catalog products unavailable without fixture prices", async () => {
    toggleWishlistItem("999");
    liveGetProductById.mockResolvedValue(null);

    const snap = await hydrateGuestWishlistSnapshot();
    expect(snap.source).toBe("api");
    expect(snap.items).toHaveLength(1);
    expect(snap.items[0]?.unavailable).toBe(true);
    expect(snap.items[0]?.title).toBe("Unavailable product");
    expect(snap.items[0]?.price.amount).toBe(0);
  });

  it("hydrates guest items from live catalog cards", async () => {
    toggleWishlistItem("42", { variantId: "77" });
    liveGetProductById.mockResolvedValue({
      id: "42",
      slug: "silk-scarf",
      title: "Silk Scarf",
      brandId: "1",
      categoryId: "1",
      brandName: "Atelier",
      price: { amount: 2500, currency: "BDT" },
      availability: "in_stock",
      imageUrl: "/scarf.jpg",
      imageAlt: "Silk scarf",
      gallery: [],
      attributes: [],
      variants: [
        {
          id: "77",
          sku: "SKU-77",
          label: "Default",
          price: { amount: 2500, currency: "BDT" },
          availability: "in_stock",
        },
      ],
      dataSource: "api",
      createdAt: "2026-01-01T00:00:00Z",
    });

    const snap = await hydrateGuestWishlistSnapshot();
    expect(snap.items[0]).toMatchObject({
      productId: "42",
      title: "Silk Scarf",
      price: { amount: 2500, currency: "BDT" },
      unavailable: false,
    });
  });

  it("single-flights guest sync after login and clears guest storage once", async () => {
    toggleWishlistItem("11");
    liveSyncWishlist.mockResolvedValue({
      source: "api",
      items: [{ id: "1", productId: "11", title: "Item", unavailable: false }],
      collections: [],
    });

    const [a, b] = await Promise.all([
      syncGuestWishlistAfterLogin("user-1"),
      syncGuestWishlistAfterLogin("user-1"),
    ]);

    expect(liveSyncWishlist).toHaveBeenCalledTimes(1);
    expect(a).toBe(b);
    expect(readGuestWishlistItems()).toEqual([]);
    clearGuestWishlist();
  });
});
