# Phase 14 — Product Catalog, Category, Brand & Media API

**Date:** 2026-11-16  
**Scope:** Authoritative catalog services and APIs (STOP after this phase)

## Visibility rules

| Audience | Rule |
|----------|------|
| Public `/api/v1/catalog/*` | `status=published` AND `published_at <= now()` AND not soft-deleted |
| Staff `/api/v1/staff/catalog/*` | Requires `catalog.manage` (Admin, Manager) |
| Draft / archived | Never returned by public APIs |

## Ownership

- **SKU / variant** distinct from product; unique `sku`
- **Base prices** on variants (`price_amount_minor`); product `default_price_amount_minor` is a denormalized display mirror of the default variant
- **Promotions** must not overwrite catalog base prices (price contract is base-only)
- **Stock** owned by Inventory (`inventory_balances`) — catalog APIs do not expose quantities

## Status transitions

`draft` ↔ `published` → `archived`; `archived` → `draft`  
Publish requires ≥1 active variant with SKU and non-negative price.

## Price display contract

```json
{
  "amount_minor": 1500000,
  "currency_code": "BDT",
  "formatted": "15000.00",
  "compare_at_amount_minor": null,
  "compare_at_formatted": null
}
```

## Facet contract

`GET /api/v1/catalog/facets` → `{ categories[], brands[], price{min_minor,max_minor,currency_code}, attributes[] }`

## Media

- Disk: `public` under `catalog/products/{id}/`
- MIME allowlist: JPEG, PNG, WebP; max 5MB
- Audited on upload/delete

## Bulk updates

`POST /api/v1/staff/catalog/products/bulk` with `idempotency_key` + up to 500 updates.  
Job table `catalog_bulk_jobs`; replaying the same key returns the same job. Prices/SKUs/stock excluded from bulk fields.

## Schema deltas (Phase 14)

- `products.seo_*`
- `category_specification_templates`
- `category_attributes`
- `catalog_bulk_jobs`

## OpenAPI

`backend/docs/openapi-catalog.yaml`

## Verification

| Check | Result |
|-------|--------|
| `php artisan migrate` | `2026_11_16_051200_enhance_catalog_for_phase_14` applied |
| `php artisan test --filter=Catalog` | 15 passed |
| `php artisan test` | **40 passed** (192 assertions) |

**Phase 14 complete. Stop here — do not start Phase 15+.**
