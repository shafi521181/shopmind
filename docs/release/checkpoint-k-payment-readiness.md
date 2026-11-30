# Checkpoint K — Payment Gateway Readiness

**Live payments:** NOT ENABLED. No live transactions performed. No fake credentials generated.

## What is actually implemented

| Provider code | Status | Evidence |
|---------------|--------|----------|
| `sandbox` | **Implemented & verified** (Feature tests) | `SandboxPaymentProvider`, webhook HMAC + idempotency |
| `cod` | **Implemented** (cash-on-delivery path) | COD service; online init unused |
| `sslcommerz` | **Config + gate only** | Env/config keys exist; manager returns `UnavailableLivePaymentProvider` even when credentials filled |
| `bkash` | **Config + gate only** | Same as SSLCommerz |
| `stripe` | **Env placeholders only** | Not routed in `PaymentProviderManager` |

Source: `backend/app/Services/Payments/PaymentProviderManager.php` — comment explicitly states real adapters are not shipped until credentials + official docs are wired.

## Sandbox behavior (current safe mode)

- `PAYMENT_PROVIDER=sandbox` (default)
- Webhook: `POST /api/v1/webhooks/payments/{provider}`
- Signature verification + idempotency key (`provider:event_id`)
- Payload sanitization (no PAN/CVV storage)
- Reconciliation via `PaymentService::applyProviderOutcome`
- Refunds: return/refund flows covered in Feature tests for COD/sandbox paths

## Production activation checklist (when approved)

1. Ship a real `SslCommerzPaymentProvider` / `BkashPaymentProvider` implementing `PaymentProvider` (initiate, parseWebhook, verifyWebhookSignature, isSandbox).  
2. Set `SSLCOMMERZ_ENABLED=true` / `BKASH_ENABLED=true` with store credentials from provider console.  
3. Set matching `*_WEBHOOK_SECRET` and register callback URL: `https://api…/api/v1/webhooks/payments/sslcommerz` (or `bkash`).  
4. Keep `*_SANDBOX=true` until staging end-to-end passes.  
5. Only then flip sandbox flags + `PAYMENT_PROVIDER` under explicit go-live approval.  
6. Monitor webhook `signature_status` / `processing_status` and failed jobs.  
7. Never enable live mode from deploy scripts.

## Gate status

**BLOCKED** for live payments — missing (a) production credentials and (b) live provider adapters.

Safe production launch path: remain on **sandbox + COD** until adapters + credentials + approval exist.
