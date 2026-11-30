# Indexing & Performance Notes (Phase 13)

## Conventions

- Surrogate `id` BIGINT PKs on transactional tables.
- Natural/business keys unique: `sku`, `order_number`, `shipment_number`, `po_number`, `invoice_number`, `ticket_number`, `rfq_number`, `attempt_ref`, `transaction_ref`.
- Idempotency: unique `idempotency_key` on `checkout_sessions`, `payment_attempts`.
- Money: `*_amount_minor` BIGINT — never FLOAT.

## Hot-path indexes (already in migrations)

| Access pattern | Index |
|----------------|-------|
| Catalog listing by category/status | `products(category_id, status)`, `products(brand_id, status)` |
| Variant lookup | unique `product_variants.sku` |
| Inventory by variant/warehouse | `inventory_balances(product_variant_id, warehouse_id)` |
| Active reservations | `inventory_reservations(status)`, `expires_at` |
| Movement ledger scan | `inventory_movements(product_variant_id, occurred_at)` |
| Order history by user | `orders(user_id, placed_at)` |
| Guest track by email | `orders(guest_email)` |
| Payment attempt status | `payment_attempts(status)` |
| Shipment tracking | `shipments(tracking_number)`, `tracking_events(shipment_id, occurred_at)` |
| CMS publish | `cms_articles(published_at)`, `cms_pages(status)` |
| Audit subject timeline | `audit_events(subject_type, subject_id, occurred_at)` |
| Integration outbox | `integration_events(status)`, `topic` |

## MySQL recommendations (production)

1. Prefer InnoDB, `utf8mb4_unicode_ci`.
2. Set `innodb_flush_log_at_trx_commit=1` for financial safety.
3. Partition candidates later: `audit_events`, `inventory_movements`, `tracking_events` by month if volume warrants.
4. Read replicas for catalog listing; writes stay on primary.
5. Avoid SELECT * on order/payment JSON snapshots in list APIs.
6. Covering index candidates after EXPLAIN: `products(status, published_at, id)` for homepage merchandising.

## Retention (policy stubs — enforce in jobs later)

| Table family | Suggested retention |
|--------------|---------------------|
| `audit_events` | 24–36 months |
| `inventory_movements` | indefinite (compliance); archive cold partitions |
| `ai_messages` | 12 months unless legal hold |
| `webhook_deliveries` | 90 days |
| `recently_viewed` | 90 days |
| Soft-deleted catalog | purge after 30–90 days |

## SQLite vs MySQL

CI/tests may use SQLite. Do not rely on MySQL-only ENUMs, generated columns, or fulltext until a MySQL-specific migration is added. Production authority is MySQL 8.4.
