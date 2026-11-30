import { describe, expect, it } from "vitest";
import {
  clampLoyaltyPoints,
  estimateLoyaltyDiscountMinor,
  loyaltyRedeemMessage,
  merchandiseMinor,
  type LoyaltyQuote,
} from "./loyalty-redeem";

const quote: LoyaltyQuote = {
  enabled: true,
  available: 500,
  max_redeemable: 200,
  min_redeem: 100,
  points_per_100_minor: 1,
};

describe("loyalty-redeem helpers", () => {
  it("clamps to server max and available", () => {
    expect(clampLoyaltyPoints(999, quote)).toBe(200);
    expect(clampLoyaltyPoints(50, quote)).toBe(50);
    expect(clampLoyaltyPoints(-1, quote)).toBe(0);
    expect(clampLoyaltyPoints(10, { ...quote, enabled: false })).toBe(0);
  });

  it("surfaces min / insufficient / cap messages", () => {
    expect(loyaltyRedeemMessage(50, quote)).toMatch(/Minimum redemption/i);
    expect(loyaltyRedeemMessage(600, quote)).toMatch(/only have/i);
    expect(loyaltyRedeemMessage(250, quote)).toMatch(/Maximum redeemable/i);
    expect(loyaltyRedeemMessage(150, quote)).toBeNull();
  });

  it("estimates discount 1:1 minor and merchandise basis", () => {
    expect(estimateLoyaltyDiscountMinor(150)).toBe(150);
    expect(merchandiseMinor(10_000, 1_000)).toBe(9_000);
    expect(merchandiseMinor(500, 900)).toBe(0);
  });
});
