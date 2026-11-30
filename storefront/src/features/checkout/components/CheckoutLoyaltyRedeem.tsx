"use client";

import { formatMoney } from "@/lib/format-money";
import {
  clampLoyaltyPoints,
  estimateLoyaltyDiscountMinor,
  loyaltyRedeemMessage,
  type LoyaltyQuote,
} from "@/features/checkout/lib/loyalty-redeem";

function taka(minor: number) {
  return formatMoney({ amount: minor / 100, currency: "BDT" });
}

type Props = {
  loading: boolean;
  signedIn: boolean;
  quote: LoyaltyQuote | null;
  enabled: boolean;
  points: number;
  onEnabledChange: (next: boolean) => void;
  onPointsChange: (next: number) => void;
};

/**
 * Compact live-checkout loyalty control.
 * Displays server quote only — never trusts a client-invented balance.
 */
export function CheckoutLoyaltyRedeem({
  loading,
  signedIn,
  quote,
  enabled,
  points,
  onEnabledChange,
  onPointsChange,
}: Props) {
  if (!signedIn) {
    return (
      <div className="rounded border border-dashed px-3 py-2 text-sm text-on-surface-variant">
        Sign in to use reward points. Redemption is applied server-side at checkout.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="rounded border px-3 py-2 text-sm text-on-surface-variant" aria-busy="true">
        Checking reward points…
      </div>
    );
  }

  if (!quote || !quote.enabled) {
    return (
      <div className="rounded border border-dashed px-3 py-2 text-sm text-on-surface-variant">
        Reward points are not available for this checkout.
      </div>
    );
  }

  if (quote.available < 1 || quote.max_redeemable < 1) {
    return (
      <div className="rounded border border-dashed px-3 py-2 text-sm text-on-surface-variant">
        {quote.available < 1
          ? "No reward points available on this account."
          : "Order merchandise total is too low to redeem points."}
      </div>
    );
  }

  const clamped = clampLoyaltyPoints(points, quote);
  const message = loyaltyRedeemMessage(enabled ? points : 0, quote);
  const estimate = enabled && !message ? estimateLoyaltyDiscountMinor(clamped) : 0;

  return (
    <fieldset className="space-y-2 rounded border px-3 py-3">
      <legend className="px-1 text-sm font-semibold">Use reward points</legend>
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          className="mt-1"
          checked={enabled}
          onChange={(e) => onEnabledChange(e.target.checked)}
        />
        <span>
          Apply points to this order
          <span className="mt-0.5 block text-xs font-normal text-on-surface-variant">
            Available {quote.available} · Max {quote.max_redeemable} · Min {quote.min_redeem}
          </span>
        </span>
      </label>

      {enabled ? (
        <label className="block text-sm font-semibold">
          Points to redeem
          <input
            type="number"
            min={0}
            max={quote.max_redeemable}
            step={1}
            value={points || ""}
            onChange={(e) => onPointsChange(Number(e.target.value || 0))}
            className="mt-1 w-full rounded border px-3 py-2 font-normal"
          />
        </label>
      ) : null}

      {enabled && estimate > 0 ? (
        <p className="text-sm text-on-surface-variant">
          Estimated discount {taka(estimate)} (final total recalculated on the server).
        </p>
      ) : null}

      {enabled && message ? (
        <p role="alert" className="text-sm text-error">
          {message}
        </p>
      ) : null}
    </fieldset>
  );
}
