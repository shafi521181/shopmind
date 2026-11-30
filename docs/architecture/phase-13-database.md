# Phase 13 — Enterprise MySQL Database Architecture

**Date:** 2026-11-16  
**Engine:** MySQL 8.4 (authoritative); SQLite allowed for local/CI tests only  
**Money convention:** `*_amount_minor` BIGINT + `currency_code` CHAR(3) (ISO 4217). BDT uses 2 fractional digits (paisa). Never FLOAT/DOUBLE for money.

## 1. Conceptual ERD (core commerce)

```mermaid
erDiagram
  users ||--o| customer_profiles : has
  users ||--o{ addresses : owns
  users ||--o{ consent_records : grants
  users }o--o{ roles : user_role
  roles }o--o{ permissions : role_permission
  teams ||--o{ team_user : has

  categories ||--o{ categories : parent
  brands ||--o{ products : brands
  categories ||--o{ products : categorizes
  products ||--o{ product_variants : has
  products ||--o{ product_media : has
  products }o--o{ attributes : product_attribute_values
  product_variants ||--o{ inventory_balances : stocked_as

  warehouses ||--o{ warehouse_bins : has
  warehouse_bins ||--o{ inventory_balances : holds
  inventory_balances ||--o{ inventory_reservations : reserves
  inventory_movements }o--|| product_variants : moves

  carts ||--o{ cart_items : contains
  carts ||--o| checkout_sessions : opens
  orders ||--o{ order_items : contains
  orders ||--o{ order_status_histories : tracks
  orders ||--o{ payment_attempts : pays
  orders ||--o{ shipments : ships
  orders ||--o{ returns : returns

  companies ||--o{ company_contacts : has
  companies ||--o{ rfqs : requests
  rfqs ||--o{ rfq_lines : lines
  rfqs ||--o{ quotations : quoted
```

Full table inventory and deferred notes: see sections below and `docs/architecture/database-ownership-matrix.md`.

## 2. Ownership & lifecycle (summary)

| Domain | Owner service | Source of truth | Soft delete? | Append-only history? |
|--------|---------------|-----------------|--------------|----------------------|
| Identity / RBAC | Auth | `users`, roles | users no (suspend) | audit_events |
| Customer profile | Account | `customer_profiles`, addresses | addresses yes | consent_records |
| Catalog | Catalog | products/variants | products/variants yes | — |
| Inventory qty | Inventory | `inventory_balances` only | no | movements, reservations ledger |
| Cart / checkout | Checkout | carts, checkout_sessions | carts yes | — |
| Orders | Order | orders + items | no | status_histories |
| Payments | Payments | payment_attempts, transactions | no | yes |
| Shipments | Fulfillment | shipments, tracking_events | no | tracking_events |
| Returns/refunds | After-sales | returns, refunds | no | inspections, refunds |
| Promotions | Merchandising | campaigns, coupons | campaigns yes | redemptions |
| AI / CRM / CMS | respective | own tables | soft where draftable | messages/events |
| Finance | Finance | invoices, receivables | no | reconciliation |
| Audit | Platform | audit_events | no | yes |

**Rule:** Authoritative on-hand quantity lives only in `inventory_balances` (+ reservations). Orders/carts never store “live stock” as truth.

## 3. Migration plan (order)

1. Keep Phase 12 `users` / Sanctum / sessions — **do not recreate**
2. RBAC + teams
3. Customer profile / addresses / consent
4. Catalog + media + attributes
5. Warehouses + inventory
6. Suppliers + purchasing
7. Carts + checkout sessions
8. Orders + payments + shipments + returns
9. Promotions + engagement + reviews
10. CRM + AI + CMS
11. Loyalty + B2B + POS + finance
12. Audit + settings + notifications + webhooks

## 4. Deferred from initial launch (schema present, APIs later)

| Domain | Why deferred |
|--------|----------------|
| POS registers / shifts | Admin POS module later |
| Multi-bin directed putaway | Schema supports bins; ops UI later |
| Gift cards + complex loyalty tiers | Tables ready; rules engine later |
| Integration outbox consumers | `integration_events` table only |
| Advanced approval workflows | Minimal `approval_requests` |
| Meilisearch sync state | Not DB-authoritative |

## 5. Verification

| Check | Result |
|-------|--------|
| `php artisan migrate:fresh --seed --force` | Pass (RBAC, Settings, CustomerDemo, Catalog seeders) |
| `php artisan test` | 25 passed (122 assertions), including `SchemaIntegrityTest` |
| Money columns | BIGINT `*_amount_minor` + `currency_code` |
| Inventory authority | Quantity only on `inventory_balances` |
| Idempotency | Unique keys on checkout sessions (and related payment paths) |
| Soft deletes | Catalog products/variants (and selected cart/address entities) |
| Docs | `database-ownership-matrix.md`, `database-indexing-notes.md` |

**Phase 13 complete. Stop here — do not start Phase 14+.**

