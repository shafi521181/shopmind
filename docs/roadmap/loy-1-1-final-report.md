# LOY-1.1 — Checkout Loyalty Points Redemption UI

**Date:** 2026-11-22  
**Mode:** Storefront UI (no `.env`, no shared MySQL, no deploy/commit)  
**Public launch:** **NOT READY**

---

## Verdict: **PASS**

Live checkout now exposes a compact **Use reward points** control that quotes the existing `/me/rewards/loyalty/quote` API and submits `loyalty_points_to_redeem` on `liveStartCheckout`. Totals preview updates when cart merchandise or points change; server recalculation remains authoritative.

---

## What landed

| Item | Detail |
| --- | --- |
| UI | `CheckoutLoyaltyRedeem` — toggle + points input; guest / loading / unavailable / min / max / insufficient states |
| Quote | Re-fetches when signed-in merchandise basis (`subtotal − cart discount`) changes |
| Submit | `loyalty_points_to_redeem` on existing checkout start contract |
| Summary | Estimated reward discount line; disclaimer that server recalculates |
| Helpers | `clampLoyaltyPoints`, `loyaltyRedeemMessage`, `estimateLoyaltyDiscountMinor` |

No loyalty/payment service rebuild. No Design redesign.

---

## Files

- `storefront/src/features/checkout/components/LiveCheckoutView.tsx`
- `storefront/src/features/checkout/components/CheckoutLoyaltyRedeem.tsx`
- `storefront/src/features/checkout/lib/loyalty-redeem.ts` (+ test)
- `storefront/src/services/live/rewards-api.ts` (+ test coverage for quote)
- `docs/roadmap/loy-1-1-final-report.md`

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `loyalty-redeem.test.ts` | **3 passed** | — |
| `rewards-api.test.ts` | **3 passed** | — |
| Combined vitest | **6 passed** | **0** |

Browser E2E: **SKIPPED**

---

## Remaining gaps

- Guests cannot redeem (sign-in required) — expected.
- Estimate uses 1 pt = 1 minor preview; final discount comes from checkout submit.
- No slider (compact number input only).

---

## Status

**PASS** · **Public launch: NOT READY**

## STOP

LOY-1.1 complete.
