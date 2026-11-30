# Proposed COM-2 roadmap

This is not authorization to implement COM-2. CAT-2.2 did not change commerce code.

The cart, checkout, order, reservation, COD, return, and manual-dispatch paths already exist and their feature tests passed on sqlite. A COM-2 build that recreates those paths would duplicate COM-1. The useful next work is verification and the gaps the current code deliberately leaves closed.

## COM-2A — Invariant verification

Re-read the order, reservation, and payment invariants on an isolated MySQL database. Do not add a second fulfillment model. Include the protected shared catalog in a read-only check that no verification command writes it.

## COM-2B — Checkout hardening only where a test fails

Cover a real double-submit and a browser refresh of the cart. Change code only when that run shows a defect. Keep the server price and the idempotency key.

## COM-2C — Cancellation and order lifecycle

The cancel-and-release path passed. Use this phase to record status transitions that the sqlite tests do not walk in a browser: placed, fulfilling, shipped, delivered, cancelled. Do not add a confirmed status; confirmation stays a timestamp.

## COM-2D — Concurrency

Add one two-process MySQL checkout race. The current oversell test is in-process. Do not weaken `lockForUpdate`.

## COM-2E — Returns and refunds

Keep the 7-day window and the rule that a return request does not restock and does not capture pending COD. Extend this phase only if a failed test shows a refund or eligibility hole.

## COM-2F — Admin operations

COM-1 already has the fulfillment and COD screens. A later pass can re-open them. Do not add a new reporting suite until the existing screens are shown to be wrong.

## COM-2G — End-to-end acceptance

One isolated guest order from cart through COD collection, then guest tracking. No live charge. No shared-database order.

## Explicitly not COM-2

Live SSLCommerz or bKash. Live courier booking and tracking URLs. Coupon program expansion. Multi-warehouse bins and package dimensions. Partial line fulfillment. B2B pricing. POS. Those stay in their own modules. Redis is still unavailable and is not a COM-2 dependency.
