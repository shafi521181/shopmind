# Checkpoint M1 — Functional Gap Matrix

**Date:** 2026-11-17  
**Policy:** Do not mark WORKING from code existence alone. Client-side pagination / local CSV / unused PATCH APIs → PARTIALLY or MISSING.

## Cross-cutting gaps (all list modules)

| Capability | Typical status | Evidence |
|------------|----------------|----------|
| List page | PARTIALLY | Mounted screens under `admin/src/features/**` |
| Detail / View | PARTIALLY / MISSING | Many entities list-only (brands, attributes, finance rows) |
| Create | PARTIALLY | Present on catalog/CMS/inventory forms |
| Edit | PARTIALLY / MISSING | Several PATCH APIs unused by UI |
| Delete / Archive | PARTIALLY | Products/CMS archive; uneven elsewhere |
| Search | PARTIALLY | Mixed server `q` vs DataTable column filter |
| Filters | PARTIALLY | Status tabs common; advanced filters rare |
| Sorting | PARTIALLY | Client-only in `DataTable` |
| Server-side pagination | MISSING (UI) | API paginators exist; UI loads then client-pages |
| Bulk actions | PARTIALLY / MISSING | Catalog bulk status only; no floating multi-select bar like references |
| Export | PARTIALLY / MISSING | Products = local Blob CSV; finance export jobs partial |
| Validation | PARTIALLY | HTML/`disabled={!field}`; no zod schemas in features |
| RBAC | PARTIALLY | Backend authoritative; nav visibility ≠ auth (footer discloses this) |
| Audit logging | PARTIALLY | Server audit explorer; few entity timelines in UI |
| API integration | PARTIALLY | Most screens call staff APIs; some JSON dumps |

## Missing View / Edit actions (explicit)

| Entity | Missing | API exists? |
|--------|---------|-------------|
| Brands | Edit drawer | Yes — `updateBrand` unused |
| Attributes | Edit drawer | Yes — `updateAttribute` unused |
| Categories | Name/slug/parent edit | Partial toggles only |
| Companies (B2B) | Edit company | Yes — `updateCompany` unused |
| Warehouses | Edit warehouse | PATCH unused |
| Coupons | Edit | Create/approve only |
| Staff profile | Edit form | Show is JSON dump |
| Finance rows | Detail + actions | List shell only |
| SEO redirects | List/edit | POST only |
| Suppliers | Entire admin module | API + PO embed only |
| Product SEO / featured / specs / sale / cost / weight | Editor fields | Mostly API/DB yes, UI no |

## Per-domain severity

| Domain | Overall | Top gaps |
|--------|---------|----------|
| Catalog | HIGH | Thin product editor; taxonomy edit; client tables |
| Orders | MEDIUM | No create; empty seed (0 orders); fulfillment OK |
| Inventory | HIGH | Form/ID workflows vs workspaces; no suppliers UI |
| CRM | MEDIUM | JSON-heavy 360; client tables |
| CMS | HIGH (ops) | Dual builders; approval; DesignView fallback; no home CMS page seeded |
| Growth | HIGH | Automation stub; coupon edit; loyalty config |
| Finance | HIGH | No detail pages |
| AI | MEDIUM | Config/list surfaces only |
| Admin/RBAC | MEDIUM | Profile/governance polish |

## Top 15 enterprise gaps vs reference admin

1. Server-side pagination + cursor UI for all large lists  
2. Enterprise product editor (SEO, sale, cost, specs, attributes, stock, gallery primary)  
3. Bulk selection floating bar (export/edit/delete) like reference  
4. Brand/attribute/category full edit drawers  
5. Inventory operational queues (not ID lookup forms)  
6. Suppliers admin  
7. Finance entity detail + PDF/actions  
8. Real marketing automation  
9. Loyalty program configuration  
10. CMS single-builder UX + publish clarity  
11. Homepage CMS seed + bridge verification  
12. Order create / advanced bulk fulfill  
13. Analytics date-range + downloadable exports  
14. Staff profile edit + role assignment UX  
15. Consistent loading/error/empty states and KPI truthfulness (no fake revenue KPIs)

## Related docs

- `checkpoint-m1-module-inventory.md`
- `checkpoint-m1-product-field-matrix.md`
- `checkpoint-m1-api-database-gaps.md`
- `checkpoint-m1-implementation-roadmap.md`
