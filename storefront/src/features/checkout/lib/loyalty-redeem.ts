export type LoyaltyQuote = {
  enabled: boolean;
  available: number;
  max_redeemable: number;
  min_redeem: number;
  points_per_100_minor: number;
};

export type LoyaltyRedeemState =
  | { kind: "hidden" }
  | { kind: "loading" }
  | { kind: "unavailable"; reason: string }
  | {
      kind: "ready";
      quote: LoyaltyQuote;
      points: number;
      estimatedDiscountMinor: number;
      error: string | null;
    };

/** Clamp requested points to server quote limits. Never invent balances. */
export function clampLoyaltyPoints(requested: number, quote: LoyaltyQuote): number {
  if (!quote.enabled) return 0;
  const n = Number.isFinite(requested) ? Math.floor(requested) : 0;
  if (n < 1) return 0;
  return Math.min(n, Math.max(0, quote.max_redeemable), Math.max(0, quote.available));
}

/**
 * Validate a redemption intent for UX messaging.
 * Final authority remains the checkout API.
 */
export function loyaltyRedeemMessage(
  points: number,
  quote: LoyaltyQuote,
): string | null {
  if (!quote.enabled || points < 1) return null;
  if (quote.available < 1) return "No reward points available.";
  if (quote.max_redeemable < 1) {
    return "This order total is too low to redeem points.";
  }
  if (points > quote.available) {
    return `You only have ${quote.available} points.`;
  }
  if (points > quote.max_redeemable) {
    return `Maximum redeemable for this order is ${quote.max_redeemable} points.`;
  }
  if (points < quote.min_redeem) {
    return `Minimum redemption is ${quote.min_redeem} points.`;
  }
  return null;
}

/** MVP valuation aligned with backend: 1 point = 1 minor unit. */
export function estimateLoyaltyDiscountMinor(points: number): number {
  return Math.max(0, Math.floor(points));
}

export function merchandiseMinor(subtotalMinor: number, discountMinor: number): number {
  return Math.max(0, Math.floor(subtotalMinor) - Math.floor(discountMinor));
}
