# Checkpoint L1 — Webhook / IPN Security

## Endpoint

`POST /api/v1/webhooks/payments/{provider}` (throttled)

## Controls

| Control | Sandbox | SSLCommerz | bKash |
|---------|---------|------------|-------|
| Signature | HMAC SHA-256 `X-Sandbox-Signature` | IPN `verify_sign`/`verify_key` MD5 scheme | Optional `X-Bkash-Signature` HMAC; else paymentID gate |
| Authoritative confirm | Payload result | `validationserverAPI` | `execute` + `query` |
| Idempotency | `provider:event_id` | `val_id` / event key | `paymentID:trxID` |
| Replay | Processed events return existing | Same | Same |
| Amount check | Compared in `PaymentService` | Same | Same |
| Card data | Stripped by `PayloadSanitizer` | card_no redacted if numeric | MSISDN kept; secrets stripped |
| Logging | No secrets / PAN | No store_passwd | No id_token / app_secret |

## Browser callbacks

`/api/v1/payments/callbacks/...` only redirect customers and may soft-reconcile. **Not** sole proof of payment.
