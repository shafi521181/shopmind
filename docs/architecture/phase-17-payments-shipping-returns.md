# Phase 17 — Payments, COD, Shipping, Returns & Refunds

**Date:** 2026-11-16  
**STOP after this phase.**

## Provider policy

| Rule | Implementation |
|------|----------------|
| Real integrations only with credentials + docs | Live drivers return `payment_provider_unavailable` / `shipping_provider_unavailable` until wired |
| Sandbox isolated & labeled | `is_sandbox=true`, mode labels in API responses |
| Never present simulated as real | Warnings on initiate/register/sync |
| Never invent live courier tracking | Only sandbox returns fictional events, prefixed `[SANDBOX/FICTIONAL]` |
| Never store card secrets | `PayloadSanitizer` strips PAN/CVV/track/OTP before persistence |

## Payments

- Contract: `App\Services\Payments\Contracts\PaymentProvider`
- Default driver: `sandbox` (`PAYMENT_PROVIDER`)
- Webhooks: `POST /api/v1/webhooks/payments/{provider}` — HMAC verified, idempotent by `provider+event_id`
- Ambiguous `unknown` → `queryStatus()` before finalize
- States: initiated / requires_action / pending / authorized / succeeded / failed / cancelled / unknown

## COD

- Eligibility by division + max amount (`shopmind.commerce.cod`)
- `cod_collections`: amount due/collected **independent** of `delivery_status`
- Remittance + reconciliation via `cod_remittances`

## Shipping

- Contract: `App\Services\Shipping\Contracts\ShippingProvider`
- Serviceability + rates; register shipment; sync tracking; delivery exceptions
- Default: sandbox courier

## Returns & refunds

Flow: request → authorize → receive → inspect → restock/dispose → approve refund → execute  
Refunds idempotent; provider refund for online; ledger note for COD.

## Config

See `backend/config/shopmind.php` keys: `payments`, `shipping_providers`, `commerce.cod`, `commerce.returns`.  
Env examples: `PAYMENT_PROVIDER=sandbox`, `PAYMENT_SANDBOX_WEBHOOK_SECRET=...`, `SHIPPING_PROVIDER=sandbox`.

## Verification (2026-11-16)

| Check | Result |
|-------|--------|
| Migrate | `2026_11_16_051500_enhance_payments_shipping_returns_phase_17` applied |
| Feature tests | `PaymentCodShippingReturnTest` — 7 passed (webhook idempotency/signature, COD collect≠delivery + remittance, fictional sandbox tracking, return→refund, sandbox initiate label, serviceability) |
| Full suite | **66 passed (371 assertions)** |
| Config docs | `backend/docs/payments-shipping-configuration.md` |
| API conventions | `docs/architecture/api-conventions.md` updated |

**Phase 17 complete. Stop here — do not start Phase 18+.**
