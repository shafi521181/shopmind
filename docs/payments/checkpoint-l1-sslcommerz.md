# Checkpoint L1 — SSLCommerz

## Documentation sources (verified)

- https://developer.sslcommerz.com/doc/v4/
- https://sandbox-gw.sslcommerz.com/doc/v4/ipn.html
- https://sandbox-gw.sslcommerz.com/doc/v4/order-validation.html

## Endpoints used

| Action | Sandbox | Live |
|--------|---------|------|
| Initiate | `POST https://sandbox.sslcommerz.com/gwprocess/v4/api.php` | `https://securepay.sslcommerz.com/...` |
| Validate | `GET .../validator/api/validationserverAPI.php` | same host swap |
| Query / refund | `GET .../validator/api/merchantTransIDvalidationAPI.php` | same |

## Adapter status

**Implemented** (`SslCommerzPaymentProvider`).

- Session initiate → `GatewayPageURL` redirect  
- IPN `verify_sign` / `verify_key` MD5 hash (official PHP library algorithm)  
- Successful IPN calls validation API; only `VALID`/`VALIDATED` → capture  
- Refund via `bank_tran_id` + `refund_trans_id`  
- Sandbox flag: `SSLCOMMERZ_SANDBOX`  

## Credentials required (not committed)

`SSLCOMMERZ_ENABLED=true`, `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`

## Live merchant sandbox E2E

**BLOCKED** — no merchant store credentials in this environment. Covered by `Http::fake` contract tests.
