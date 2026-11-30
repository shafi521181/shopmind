# B2B & POS configuration (Phase 21)

## Environment

| Variable | Default | Meaning |
|----------|---------|---------|
| `B2B_QUOTE_VALIDITY_DAYS` | `14` | Default quotation validity |
| `B2B_REQUIRE_QUOTE_APPROVAL` | `true` | Gate send behind approval |
| `B2B_ENFORCE_CREDIT_LIMIT` | `true` | Block conversion when over limit |
| `POS_ALLOW_OFFLINE_QUEUE` | `true` | Accept offline client events |
| `POS_MAX_CASH_VARIANCE_MINOR` | `5000` | Soft guidance for till variance (recorded, not auto-bypassed) |
| `POS_MAX_MANUAL_DISCOUNT_BPS` | `2000` | Cap for manager (store) discounts as a share of subtotal (2000 = 20%). Requires `pos.manage`. |
| `TAX_RATE_BPS` | `0` | Shared commerce tax rate (`shopmind.commerce.tax_rate_bps`); POS uses the same value as web checkout. |

Non-env settings (Checkpoint F1.3):

- `shopmind.pos.search_per_page` = `24`: POS product grid page size (the API caps `per_page` at 48).
- `shopmind.pos.payment_methods`: the methods shown at the counter, each with `label`, `available` and `reason`. Card and `mobile_wallet` (bKash / Nagad) ship as unavailable.

Hard restrictions (not env-overridable for silent bypass):

- `shopmind.pos.offline_must_revalidate_inventory` = `true`
- `shopmind.pos.offline_must_revalidate_payment` = `true`
- `PosSaleService::SETTLEABLE_METHODS` = `['cash']`. Marking card or wallet as `available` in config does **not** let them settle; a verified integration with server-side confirmation must be built first.

Coupon channels: coupons carry `eligibility.channels` (`web`, `pos`). A coupon with no channel list is treated as **web-only**, so existing coupons never become valid at the counter by accident.

## Money

All amounts are integer minor units (`*_amount_minor`) with `currency_code` (default `BDT`).

## Offline consistency

1. Client queues a sale with `client_event_id`.
2. Server stores `pos_offline_sync_logs` as `received`.
3. On process: rebuild cart against live inventory; require payment method; checkout via shared POS sale path.
4. On failure: status `rejected` + `rejection_reason` — inventory/payment are never skipped.
