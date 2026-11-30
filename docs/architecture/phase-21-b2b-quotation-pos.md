# Phase 21 — Corporate B2B, Quotation & POS Services

**Date:** 2026-11-16  
**STOP after this phase.**

## Rules

| Rule | Implementation |
|------|----------------|
| Single-vendor only | Corporate accounts buy from ShopMind; no marketplace sellers |
| Shared catalog / inventory / orders / payments | Quote→order and POS checkout create `orders` + inventory reservations |
| No separate stock or finance ledgers | ATS balances + company credit exposure counters + receivables refs |
| Buyer PO ≠ supplier PO | `rfqs.buyer_po_reference` is buyer-issued; procurement POs unchanged |
| Offline must not silently bypass | `PosOfflineSyncService` revalidates inventory + payment; rejects with reason |

## B2B

1. Corporate accounts (`companies` + credit fields)
2. Company contacts
3. RFQ submission
4. RFQ assignment
5. Corporate price lists + items
6. Contract pricing rules
7. Quotation builder from RFQ
8. Quotation revisions
9. Quote approval workflow (`draft → pending_approval → approved → sent → accepted`)
10. Quote acceptance
11. Idempotent quotation→order (`idempotency_key` / `converted_order_id`)
12. Corporate invoice + `receivable_ref` / `receivables`
13. Credit-limit validation (`CreditLimitService` + `finance.credit`)

## POS

14. Register management  
15. Cashier sessions (`pos_shifts`)  
16. POS cart  
17. Barcode/SKU lookup  
18. Shared inventory validation  
19. POS payment recording (`payment_attempts` provider `pos_register`)  
20. Receipt generation (`receipt_number` + `receipt_payload`)  
21. Returns / exchanges (`pos_returns`)  
22. Register closing + cash reconciliation  
23. Offline sync with explicit reject-on-failure  
24. Audit events + RBAC (`pos.operate` / `pos.manage`)

## Permissions

`b2b.view`, `b2b.manage`, `b2b.quote_approve`, `pos.operate`, `pos.manage`, `finance.credit`

## APIs (staff)

- `/api/v1/staff/b2b/*` — companies, RFQs, quotations, price lists, contracts
- `/api/v1/staff/finance/companies/{company}/credit-limit`
- `/api/v1/staff/pos/*` — registers, shifts, carts, checkout, receipts, returns, offline sync

### POS terminal endpoints added in Checkpoint F1.3

All endpoints live under `/api/v1/staff/pos` and require `pos.operate` unless marked.

| Method + path | Purpose |
|---------------|---------|
| `GET shifts/{shift}/products` | Paginated product search (`q`, `category_id`, `brand_id`, `page`, `per_page` ≤ 48) with register-warehouse stock |
| `GET shifts/{shift}/products/{product}` | Variant axes and combinations (SKU, price, stock, image) |
| `GET catalog-filters` | Active categories and brands |
| `GET payment-methods` | Configured counter methods with availability and reason |
| `GET customers?q=` | Active customer search (minimum 2 characters, 8 results, masked contact details) |
| `GET registers/{register}/held-carts` | Held carts for a register |
| `PATCH` / `DELETE carts/{cart}/lines/{line}` | Change quantity / remove a line (scoped binding) |
| `DELETE carts/{cart}/lines` | Clear the cart |
| `DELETE carts/{cart}` | Void the cart |
| `PUT carts/{cart}/customer` | Attach a customer, or `null` for walk-in |
| `POST` / `DELETE carts/{cart}/coupon` | Apply or remove a POS-eligible coupon |
| `POST` / `DELETE carts/{cart}/manual-discount` | Manager discount: fixed or percent, reason required, capped; **`pos.manage`** enforced in the service |
| `POST carts/{cart}/hold`, `POST carts/{cart}/resume` | Hold (no stock reservation) and resume (same register, recalculated) |
| `GET sales/{sale}/return-eligibility` | Sold, returned and returnable quantities, plus prorated unit refund |
| `POST sales/{sale}/returns` | **Moved to `pos.manage`**; requires a reason and supports cash refunds only |

Checkout (`POST carts/{cart}/checkout`) accepts `expected_total_amount_minor` and returns `409 pos_total_changed` when the server's recalculated total differs. Only `cash` can settle; other methods return `422 payment_method_unavailable`.

## Config

`shopmind.b2b.*`, `shopmind.pos.*` — see `backend/docs/b2b-pos-configuration.md`

## Verification (2026-11-16)

| Check | Result |
|-------|--------|
| Migrate | `2026_11_16_051900_enhance_b2b_pos_phase_21` applied |
| Feature tests | `B2bPosPhase21Test` — 3 passed (RFQ/quote/approval/idempotent convert + credit, POS sale/receipt/return/close + offline reject + RBAC, credit-limit block) |
| Full suite | **90 passed (651 assertions)** |
| Config | `backend/docs/b2b-pos-configuration.md` |
| OpenAPI | `backend/docs/openapi-b2b-pos.yaml` |

**Phase 21 complete. Stop here — do not start Phase 22+.**
