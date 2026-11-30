import { describe, expect, it } from "vitest";
import { guestShellState } from "./shell";

describe("guestShellState", () => {
  it("starts unauthenticated with zero counts", () => {
    const state = guestShellState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.counts.cartItemCount).toBe(0);
    expect(state.counts.wishlistItemCount).toBe(0);
    expect(state.counts.cartSubtotalAmount).toBeNull();
    expect(state.currency).toBe("BDT");
  });
});
