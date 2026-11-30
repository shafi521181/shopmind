# Checkpoint L1 — Payment Architecture

**Date:** 2026-11-17  
**Deploy / live mode:** Not activated

## Existing stack (preserved)

| Layer | Role |
|-------|------|
| `PaymentProvider` contract | initiate, verifyWebhookSignature, parseWebhook, queryStatus, refund |
| `PaymentProviderManager` | Resolves `sandbox` \| `sslcommerz` \| `bkash` \| unavailable stub |
| `PaymentService` | Creates attempts; applies outcomes; amount/currency mismatch → fail |
| `PaymentWebhookService` | Signature check, idempotent events, server-side apply |
| `CodService` | COD unchanged |
| `RefundService` | Provider refund + ledger; COD path separate |
| Admin `OrderResource.payment_attempts` | Visibility for staff order detail |

## L1 additions

- `SslCommerz\SslCommerzClient` + `SslCommerzPaymentProvider` (v4 EasyCheckout)
- `Bkash\BkashClient` + `BkashPaymentProvider` (Tokenized Checkout mode `0001`)
- Browser callback routes under `/api/v1/payments/callbacks/*` (non-authoritative redirects)
- IPN/webhook still `POST /api/v1/webhooks/payments/{provider}`

## Authority rules

1. Frontend never sets payment status.  
2. SSLCommerz browser success ≠ paid — IPN + `validationserverAPI` required.  
3. bKash browser callback triggers server **execute/query** — not trust-on-redirect.  
4. Duplicate webhooks / transactions are idempotent.  
5. Amount/currency mismatches force failed attempt (no capture).

## Default production posture

`PAYMENT_PROVIDER=sandbox` until merchant credentials + explicit approval.
