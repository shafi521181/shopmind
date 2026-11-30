# Checkpoint M1 — API & Database Gaps

**Date:** 2026-11-17  
**Rule:** Do not invent schema. Gaps below are evidenced from migrations, requests, resources, and admin services.

## Database gaps (missing columns/tables)

| Capability | Gap |
|------------|-----|
| Product dimensions | No L/W/H on products/variants |
| Warranty | No warranty fields |
| Product shipping class | No product-level shipping columns |
| Related / upsell / cross-sell | No `product_relations` (or similar) table |
| AI description | No product AI content column |
| Product search embeddings | No catalog embedding/index table (AI search is separate analytics) |
| Subcategory FK | Only `categories.parent_id` hierarchy |

## Database present but incomplete contracts

| Field | Present | Gap |
|-------|---------|-----|
| `compare_at_amount_minor` | Variant column | Not in admin UI |
| `cost_amount_minor` | Variant column (finance enhance) | Not in Store/UpdateVariantRequest or ProductVariantResource |
| `weight_grams` | Variant column | Not in admin UI |
| SEO title/description/keywords | Product columns | Not in admin UI |
| `is_featured` | Product column | Not in admin UI |
| Specs / attribute values | Tables + sync APIs | Not on Product Editor |
| Media reorder / primary | Columns + APIs | UI upload/delete only |

## API gaps / mismatches

| Issue | Detail |
|-------|--------|
| List over-fetch | Staff product index eager-loads all variants |
| CMS list over-fetch | Pages index eager-loads all sections |
| Price shape | Variant resource nests price; admin list sometimes expects flat `price_amount_minor` |
| Unused PATCH from UI | `updateBrand`, `updateAttribute`, `updateCompany`, warehouse update |
| Auth session from non-browser clients | Direct PowerShell login hit `Session store not set on request` when Sanctum stateful session middleware not engaged — browser SPA OK |
| Unauthenticated staff probes | Returned 500 (not clean 401) in one probe set — harden error paths |
| Export APIs | Product CSV is client-side; server export incomplete for catalog |
| Summary/KPI endpoints | Missing dedicated staff summary APIs; UI invents counts from pages |

## RBAC / audit

| Area | Status |
|------|--------|
| Backend permission middleware | Present on staff routes |
| UI gates | `RequirePermission` / `hasPermission` uneven |
| Nav filtering | UX only — not authorization |
| Mutation audit | Server-side assumed; few UIs surface entity audit timelines |

## Seed / data gaps affecting verification

| Data | Count | Impact |
|------|------:|--------|
| Products | 13 | List/editor OK |
| Orders | 0 | Order detail/fulfillment NOT VERIFIED end-to-end |
| Attributes | 0 | Attribute UX empty |
| CMS pages | 3 | No `home` CMS page; Help/Journal/About only |
| Customers (users) | 2 | Thin CRM sample |

## Recommended API/DB work order (for later phases)

1. Slim list DTOs + server pagination contracts  
2. Complete variant write path for compare-at, cost, weight  
3. Product editor field parity with existing columns  
4. New migrations only for dimensions/warranty/relations/AI when M4 approved  
5. CMS list DTO without full section payloads  
6. Consistent 401/403 JSON for staff routes  
7. Catalog import/export job APIs
