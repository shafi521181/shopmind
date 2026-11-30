# Checkpoint M1 — Admin Module Inventory

**Date:** 2026-11-17  
**Scope:** Audit only (no M2 redesign/development)  
**Sources:** `admin/src/routes/index.tsx`, `admin/src/config/navigation.ts`, `admin/src/features/**`, `backend/routes/api.php`, live browser session as Demo Admin

## Summary counts

| Metric | Value |
|--------|------:|
| Top-level sidebar modules | 17 |
| Approximate feature routes / screens | ~120 |
| Modules classified WORKING (enterprise-complete) | 0 |
| Modules classified PARTIALLY WORKING | 17 (all mounted groups) |
| Modules classified BROKEN (unusable shell) | 0 |
| Modules still on `ModulePlaceholderPage` | 0 (component unused) |

**Verdict:** Admin is broadly **mounted and API-backed**, but almost every module is **PARTIALLY WORKING** relative to enterprise expectations (server pagination, full View/Edit, export, bulk, polished detail UX).

## Top-level navigation groups

| Group | Sidebar items | Approx. screens |
|-------|--------------:|----------------:|
| Overview | 1 | 1 |
| Commerce | 4 | ~27 |
| Customers & Sales | 3 | ~12 |
| Growth | 2 | ~10 |
| AI & Intelligence | 1 | 9 |
| Content | 2 | ~15 |
| Finance & Insights | 2 | ~20 |
| Administration | 2 | ~26 |

## Classification legend

| Status | Meaning |
|--------|---------|
| WORKING | Purpose-complete for ops, with server paging/export where expected, verified or strongly evidenced |
| PARTIALLY WORKING | Mounted + API-wired, but client-side tables, thin forms, missing View/Edit, or stub UX |
| BROKEN | Route exists but fails to load or cannot complete primary action |
| MISSING | Expected enterprise capability absent |
| NOT VERIFIED | Code exists; browser/data not confirmed in this checkpoint |

## Module inventory (condensed)

### Overview
| Module | Status | Notes |
|--------|--------|-------|
| Executive dashboard | PARTIALLY | KPIs/sample orders; not full commerce analytics workspace |

### Commerce
| Module | Status | Notes |
|--------|--------|-------|
| Orders directory + detail | PARTIALLY | List + fulfillment detail; no create/manual order; client table |
| Products directory/create/editor | PARTIALLY | CRUD basics; thin editor; local CSV export; client pagination |
| Categories / Brands / Attributes | PARTIALLY | List + create/delete; brand/attribute **edit UI missing** |
| Catalog media / bulk | PARTIALLY | Product-scoped media; bulk status jobs only |
| Inventory (11 screens) | PARTIALLY | Mix of lists and ID/form workflows; no suppliers module |
| POS (6 screens) | PARTIALLY | Operate/manage flows present; UX operational but not enterprise polish |

### Customers & Sales
| Module | Status | Notes |
|--------|--------|-------|
| Customers + 360 | PARTIALLY | Directory + 360 with JSON-heavy panels |
| Segments / Inbox / Conversations | PARTIALLY | API-backed; client tables |
| B2B companies/RFQ/quotes/pricing | PARTIALLY | Company **edit unused**; receivables JSON |
| Support tickets | PARTIALLY | List + detail workflow |

### Growth
| Module | Status | Notes |
|--------|--------|-------|
| Campaigns / coupons / flash | PARTIALLY | Builder exists; coupon edit missing |
| Automation | PARTIALLY | Quote/reverse helpers — not journey builder |
| Loyalty / referrals / gift cards | PARTIALLY | Ops forms + lists; no program config UI |

### AI
| Module | Status | Notes |
|--------|--------|-------|
| Dashboard / usage / sessions / evals / approvals / incidents | PARTIALLY | Mostly list/JSON/config views |

### Content
| Module | Status | Notes |
|--------|--------|-------|
| CMS pages + Visual + Form builders | PARTIALLY | Controls exist; workflow/DesignView/dual-builder confuse owners |
| Articles / media / nav / forms / schedules | PARTIALLY | Functional shells |
| SEO | PARTIALLY | Redirect create only |
| Reviews moderation/reporting/analytics | PARTIALLY | Status moderation + KPIs |

### Finance & Insights
| Module | Status | Notes |
|--------|--------|-------|
| Finance lists (transactions…chargebacks) | PARTIALLY | Generic list; **no detail pages** |
| Reconciliation / approvals / reports | PARTIALLY | Operational hooks present |
| Analytics rollups / exports | PARTIALLY | Dashboards; export UX incomplete |

### Administration
| Module | Status | Notes |
|--------|--------|-------|
| Staff / invitations / teams / RBAC tools | PARTIALLY | Profile is JSON dump; role tools exist |
| Settings / security / audit / credentials / webhooks | PARTIALLY | Settings credentials verified in browser |

## Evidence anchors

- Routes: `admin/src/routes/index.tsx`
- Nav: `admin/src/config/navigation.ts`
- Client tables: `admin/src/components/ui/DataTable.tsx` (`pageSize` default 10, client slice)
- Unused placeholder: `admin/src/app/ModulePlaceholderPage.tsx` (no route imports)
- Staff API: `backend/routes/api.php`

## Browser confirmation (sample)

| Screen | Result |
|--------|--------|
| `/commerce/catalog/products` | Loaded 13 products; Archive/Delete actions; Export/Add |
| `/commerce/catalog/products/1` | Product editor Basics/Variants/Media |
| `/content/cms` | 3 pages (Help, Journal, About); Form editor links prominent |
| `/content/cms/visual/3` | Visual builder with Add/Hide/Dup/Del/Up/Down/Save draft/Publish |
| `/admin/settings/credentials` | Credential create form |

See also: `checkpoint-m1-browser-verification.md`, `checkpoint-m1-functional-gap-matrix.md`.
