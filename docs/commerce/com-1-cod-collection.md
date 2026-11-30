# COM-1 COD collection

Collection is not delivery, and collection is not merchant settlement.

## Record

`POST /api/v1/staff/cod/collections/{collection}/collect` locks the collection.

- Status `collected`, or outstanding below 1, returns `duplicate_collection`.
- Amount above outstanding returns `invalid_amount`. The service does not cap the amount.
- A smaller amount sets status `partial`. Payment stays `pending`.
- An amount that covers `amount_due` sets status `collected`, `collected_by`, `courier_code`, and `collected_at`.
- Only that full collection sets order `payment_status` to `paid` and writes timeline "COD collected".
- It does not create a gateway transaction and it does not mark the shipment delivered.

`POST /api/v1/staff/orders/{orderNumber}/payment-status` with `paid` on `payment_method_code=cod` returns `cod_collection_required`. Non-COD overrides are unchanged.

## Three amounts

| Meaning | Where it lives |
| --- | --- |
| Customer cash recorded | collection `collected`, with collector and `courier_code` |
| Courier still owes the merchant | collection `collected` and no reconciled remittance |
| Merchant received settlement | `CodRemittance` status `reconciled` |

`createRemittance` still requires `collection_status=collected`. `reconcileRemittance` is unchanged. COM-1 did not create a remittance for the browser order, so merchant settlement for that test collection stays open.

## Reversal

`POST /api/v1/staff/cod/collections/{collection}/reverse` requires `orders.manage` and `finance.manage`, plus a reason (max 255).

- Nothing collected returns `nothing_to_reverse`.
- A `cod_remittance_items` row returns `collection_remitted`.
- Otherwise `amount_collected` returns to 0, status returns to `due`, and `collected_at` is cleared.
- Timeline records the old amount, the reason, and the staff user.
- If the COD order was `paid`, payment returns to `pending`.
- No refund row and no gateway transaction are created.

Support can collect. Support cannot reverse (403). Manager and Admin can reverse.

## Browser test record

This is a simulated collection, not money received by the shop.

Order `ORD-20261120-PCUINBCS`. Amount due 205000 minor (BDT 2,050.00). Amount recorded 205000. Status `collected`. Reference `TEST-COURIER-COM1`. Collector Demo Admin. Collected at about 2026-11-20T13:55:34+00:00. Payment became `paid` only after this record. No remittance was created.
