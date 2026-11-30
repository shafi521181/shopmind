import { beforeEach, describe, expect, it } from "vitest";
import {
  clearGuestWishlist,
  getWishlistSnapshot,
  readGuestWishlistItems,
  resetGuestWishlistSyncLock,
  syncGuestWishlistToUser,
  toggleWishlistItem,
} from "./wishlist";
import { WISHLIST_GUEST_KEY, WISHLIST_USER_PREFIX } from "@/config/auth";

describe("wishlist sync", () => {
  beforeEach(() => {
    localStorage.clear();
    resetGuestWishlistSyncLock();
  });

  it("dedupes guest items into the authenticated wishlist", () => {
    toggleWishlistItem("p1");
    toggleWishlistItem("p2");
    toggleWishlistItem("p1", { userId: "user-1" });

    const synced = syncGuestWishlistToUser("user-1");
    const ids = synced.items.map((i) => i.productId).sort();
    expect(ids).toEqual(["p1", "p2"]);
    expect(localStorage.getItem(WISHLIST_GUEST_KEY)).toContain('"items":[]');
    expect(localStorage.getItem(`${WISHLIST_USER_PREFIX}user-1`)).toBeTruthy();
    expect(getWishlistSnapshot("user-1").items.length).toBe(2);
  });

  it("exposes guest items for API sync payload", () => {
    toggleWishlistItem("11");
    toggleWishlistItem("22");
    const payload = readGuestWishlistItems();
    expect(payload.map((i) => i.productId).sort()).toEqual(["11", "22"]);
    clearGuestWishlist();
    expect(readGuestWishlistItems()).toEqual([]);
  });
});
