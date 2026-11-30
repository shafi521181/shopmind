# Checkpoint F1.3 — POS Payments

## Policy

The counter may only settle a sale through a method with a **verified, server-side confirmation path**. Today that is cash: it is counted at the till and reconciled at shift close.

| Method | Shown | Can settle | Why |
|--------|-------|------------|-----|
| Cash | Yes | **Yes** | Tender is counted by the cashier, change is computed on the server, and the till is reconciled at shift close |
| Card | Yes, disabled | No | No verified card-terminal integration is configured for in-store sales |
| bKash / Nagad (`mobile_wallet`) | Yes, disabled | No | No verified merchant confirmation flow is configured for the counter |
| Split / mixed tender | No | No | Existing services record one `payment_attempts` row per POS order; split tenders could not be reconciled safely |

The methods are configured in `shopmind.pos.payment_methods` (label, available, reason). They are **also** limited in code by `PosSaleService::SETTLEABLE_METHODS = ['cash']`, so flipping `available` to `true` in config cannot enable an unverified method. The UI reads `GET staff/pos/payment-methods`. It disables unavailable methods with the server's reason in a tooltip, and adds the note "Card and wallet need a verified in-store integration."

## What a cash sale records

Everything is written in the checkout transaction:

- `payment_attempts`: `provider=pos_register`, `method_code=cash`, `status=succeeded`, and `amount_minor` equal to the order total. `provider_payload` holds the tender, the change and the register id. The idempotency key is `pay-pos-{order idempotency key}`.
- `orders.payment_status = paid`, with a timeline entry "POS cash payment recorded".
- `pos_sales`: `payment_method`, `amount_tendered_minor`, `change_amount_minor`.
- Short tender is rejected (`422 insufficient_tender`). No partial-paid state exists.

A failed checkout rolls back completely. No path marks a failed or unconfirmed payment as paid.

## Refunds

- Cash sales are refunded in cash at the counter (`pos_returns.refund_method = cash`). The amount is prorated and capped at what was paid.
- A sale paid any other way returns `422 refund_method_unavailable`. The refund must go through the provider refund flow in Payments, so no POS refund record is faked.

## Evidence

### Automated (Laravel, `F1_3PosTerminalTest`)

- `test_electronic_payments_are_rejected_without_creating_paid_records`:
  - `payment-methods` reports cash available, and card and wallet unavailable with a reason;
  - `card` and `mobile_wallet` checkouts return `422 payment_method_unavailable`, and an unknown method (`bitcoin`) returns `422 invalid_payment_method`;
  - afterwards there are **0** orders, **0** `payment_attempts`, **0** `pos_sales`, and stock is unchanged (20).
- `test_cash_sale_revalidates_totals_is_idempotent_and_moves_stock`:
  - short tender returns `422 insufficient_tender`;
  - after a catalog price change, the stale `expected_total_amount_minor` returns `409 pos_total_changed` with 0 orders written;
  - the re-read total succeeds with the correct change;
  - a replay with the same key returns the same sale, with exactly 1 order and 1 payment attempt (`method_code=cash`);
  - the same key on a different cart returns `409 idempotency_key_conflict`.

### Browser / API, run separately against the dev DB with a real session

- Card checkout: `422 payment_method_unavailable`. Wallet checkout: `422 payment_method_unavailable`.
- A tampered `expected_total_amount_minor`: `409 pos_total_changed`.
- The dev DB after all of the above holds exactly **one** `pos_register` payment attempt:

```json
[{"id":1,"method_code":"cash","status":"succeeded","amount_minor":247500,
  "idempotency_key":"pay-pos-pos-1-34d8ba1d-d16c-427c-a443-9231e8c2e50f"}]
```

No card or wallet attempts, orders or sales exist. No electronic paid transaction was created.

### Admin (Vitest, `posTerminal.test.tsx`)

- Card and bKash / Nagad buttons render disabled.
- The confirm button ("Confirm Cash …"), clicked twice in one tick, sends **one** checkout request. After that attempt fails (simulated 500), the retry reuses the **same** idempotency key and sends the server-provided `expected_total_amount_minor`.
