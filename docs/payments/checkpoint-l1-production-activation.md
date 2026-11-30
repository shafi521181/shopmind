# Checkpoint L1 — Production Activation Readiness

**Live payments are NOT enabled. Do not set `*_SANDBOX=false` without explicit approval.**

## Env inventory (payment)

| Variable | Purpose |
|----------|---------|
| `PAYMENT_PROVIDER` | `sandbox` (default) \| `sslcommerz` \| `bkash` |
| `SSLCOMMERZ_ENABLED` | Gate |
| `SSLCOMMERZ_STORE_ID` / `SSLCOMMERZ_STORE_PASSWORD` | Secrets |
| `SSLCOMMERZ_SANDBOX` | Host selection |
| `SSLCOMMERZ_TIMEOUT` | Seconds |
| `BKASH_ENABLED` | Gate |
| `BKASH_APP_KEY` / `BKASH_APP_SECRET` / `BKASH_USERNAME` / `BKASH_PASSWORD` | Secrets |
| `BKASH_SANDBOX` / `BKASH_BASE_URL` | Host |
| `BKASH_WEBHOOK_SECRET` | Optional HMAC |
| `BKASH_TIMEOUT` | Seconds |
| `APP_URL` | Builds callback + IPN URLs |

## Callback / IPN URLs to register with providers

- IPN: `{APP_URL}/api/v1/webhooks/payments/sslcommerz`  
- Success/Fail/Cancel: `{APP_URL}/api/v1/payments/callbacks/sslcommerz/{success|fail|cancel}`  
- bKash callback: `{APP_URL}/api/v1/payments/callbacks/bkash`

## Activation checklist (when approved)

1. Obtain merchant credentials (never commit).  
2. Enable provider with `*_SANDBOX=true` first.  
3. Register callback/IPN URLs on provider panel.  
4. Run real sandbox E2E (success/fail/cancel/refund).  
5. Monitor webhook events + reconciliation errors.  
6. Only then flip `*_SANDBOX=false` under written approval.  
7. Keep COD available as fallback.

## Gate

| Item | Status |
|------|--------|
| Adapters implemented | **PASS** |
| Contract tests | **PASS** |
| Merchant credentials | **BLOCKED** |
| Live mode | **NOT ACTIVATED** |
| Production GO | **NO-GO** |
