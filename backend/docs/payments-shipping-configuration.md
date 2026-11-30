# Payments & Shipping Configuration

## Defaults (local / CI)

```env
PAYMENT_PROVIDER=sandbox
PAYMENT_SANDBOX_WEBHOOK_SECRET=sandbox-webhook-secret
SHIPPING_PROVIDER=sandbox
COD_ENABLED=true
```

Sandbox responses always include explicit labels such as `SANDBOX — not a real payment` and `[SANDBOX/FICTIONAL]` tracking copy.

## Enabling a live payment gateway

1. Obtain official API documentation and credentials from the provider.
2. Set `SSLCOMMERZ_ENABLED=true` (or `BKASH_ENABLED=true`) **and** all required secrets.
3. Implement a real adapter under `App\Services\Payments\Providers` implementing `PaymentProvider`.
4. Until that adapter exists, the manager returns `UnavailableLivePaymentProvider` (HTTP 503) — it will **not** fake live captures.

## Webhook security

- Sandbox: HMAC-SHA256 of raw body using `PAYMENT_SANDBOX_WEBHOOK_SECRET`, header `X-Sandbox-Signature`.
- Live: provider-specific signature verification in the adapter (`verifyWebhookSignature`).
- Duplicate `provider + provider_event_id` callbacks are no-ops after first successful process.

## Card data

Never persist `card_number`, `cvv`, track data, or OTP. `PayloadSanitizer` redacts these before DB write.

## COD

- Eligibility: `shopmind.commerce.cod.eligible_divisions` + `max_amount_minor`.
- Collection status is independent of delivery status.
- Courier remittance reconciliation is a staff operation under `/api/v1/staff/cod/remittances`.

## Shipping

- Default sandbox courier invents only clearly labeled fictional tracking.
- Pathao/Steadfast require credentials; without them the API returns `shipping_provider_unavailable`.
