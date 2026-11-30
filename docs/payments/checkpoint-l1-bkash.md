# Checkpoint L1 — bKash

## Documentation sources (verified)

- https://developer.bka.sh/docs/tokenized-checkout-process
- https://developer.bka.sh/docs/grant-token-2
- https://developer.bka.sh/docs/create-payment-1
- https://developer.bka.sh/docs/execute-payment-2
- https://developer.bka.sh/docs/query-payment-3
- https://developer.bka.sh/docs/refund-transaction-4

## Product

Tokenized Checkout, payment mode **`0001`** (checkout without prior agreement).

## Endpoints used

Base (sandbox default): `https://tokenized.sandbox.bka.sh/v1.2.0-beta`  
Base (live default): `https://tokenized.pay.bka.sh/v1.2.0-beta`  
Override: `BKASH_BASE_URL` (onboarding may share a custom base).

| Step | Path |
|------|------|
| Grant token | `POST /tokenized/checkout/token/grant` |
| Create | `POST /tokenized/checkout/create` |
| Execute | `POST /tokenized/checkout/execute` |
| Query | `POST /tokenized/checkout/payment/status` |
| Refund | `POST /tokenized/checkout/payment/refund` |

Timeouts: 30s (documented default).

## Adapter status

**Implemented** (`BkashPaymentProvider`).

- Cached `id_token` with expiry margin  
- Create → customer `bkashURL`  
- Callback/webhook → execute (+ query fallback)  
- Partial refunds supported by provider (up to 10) when credentials exist  
- Optional `BKASH_WEBHOOK_SECRET` HMAC; otherwise paymentID presence + authoritative execute/query  

## Credentials required

`BKASH_ENABLED=true`, `BKASH_APP_KEY`, `BKASH_APP_SECRET`, `BKASH_USERNAME`, `BKASH_PASSWORD`

## Live merchant sandbox E2E

**BLOCKED** — no bKash merchant entitlement/credentials here. Contract tests use `Http::fake`.
