# Checkpoint M1 — Enterprise Admin UI/UX Audit

**Date:** 2026-11-17  
**Reference direction:** Owner-supplied Biosynthesia / Bloom admin designs (KPI cards, denser tables, status pills, bulk floating bar, product thumbnails, polished RBAC).  
**Constraint:** Audit only — no redesign in M1.

## Global shell

| Area | Finding | Severity |
|------|---------|----------|
| Sidebar | Functional grouped nav; letter tiles vs icon system in references; footer admits “Nav visibility ≠ authorization” | Medium |
| Header | Global search Ctrl+K present; notification bell; profile menu | Low |
| Dev banner | Orange “Development data / local admin” always visible | Expected locally; remove in prod builds |
| Consistency | `surface-panel` language shared; many screens still form/JSON stubs | High |
| Loading / error | Spinner on tables; toast errors; uneven skeletons | Medium |

## Dashboard

- PARTIALLY: sample/ops KPIs, not enterprise commerce dashboard (sales/revenue/customers trends with truthful sources).  
- Risk: inventing live metrics — keep source-labeled KPIs (current product KPIs already say “Listed in view”).

## Data tables vs references

| Reference expectation | Current | Gap |
|-----------------------|---------|-----|
| Server pagination “1–10 of N” | Client page of loaded rows | High |
| Row thumbnails + category sublabel | Products yes (partial) | Medium |
| Status color pills | StatusBadge present | Low |
| Bulk floating bar (N selected → Export/Edit/Delete) | Missing | High |
| Dedicated View + Edit icons | Often Publish/Archive/Delete only; name link = edit | Medium |
| Filter + secondary search | Mixed | Medium |
| Grid/list toggle | Missing | Low |

## Product directory / editor

| Issue | Severity |
|-------|----------|
| Editor is Basics + Variants + Media only — not enterprise merchandising form | Critical |
| No SEO / sale / cost / specs / stock / featured UI | Critical |
| No dedicated View mode (always edit) | Low |
| Export is local CSV of current rows | High |
| KPIs are filter-window counts, not store analytics | Medium |
| Missing stock column / sell vs base price columns from reference | High |

## Orders / Customers

| Issue | Severity |
|-------|----------|
| Orders seed empty (0) — empty states OK but cannot validate fulfillment UX end-to-end | Medium |
| Customer 360 shows truncated JSON panels — unprofessional | High |
| No enterprise KPI strip matching references on every list | Medium |

## Attributes / Brands / Categories

| Issue | Severity |
|-------|----------|
| Brands/Attributes: create + delete, **no edit** | High |
| Attributes seed count 0 — empty taxonomy UX | Medium |
| No color swatch / attribute option rich UI from Bloom reference | Medium |

## CMS Builder

| Issue | Severity |
|-------|----------|
| Visual builder is capable but dense; sidebar remains visible (chrome clutter vs focus mode) | Medium |
| Directory labels emphasize Form editor over Visual | High (ops confusion) |
| Draft status not obvious relative to storefront DesignView | Critical for owner trust |
| Inspector fields include raw JSON chips string — not friendly | Medium |
| Homepage manager does not land in Visual | High |

## Media Library / Settings

| Issue | Severity |
|-------|----------|
| Catalog media is product-scoped, not full DAM like references | Medium |
| Settings deep IA (many subroutes) — workable but dense | Low |
| Credentials page verified functional | — |

## Dead / weak affordances

- Product Export (client-only) looks like server export.  
- Marketing Automation page is not automation.  
- Finance rows lack View.  
- Staff profile “detail” is JSON.  
- SEO page = create redirect only.  
- SPA: click updates URL before content swap — feels broken/slow.

## Design-system debt for M2

1. Tokenize spacing/radius/type to match premium admin (without copying purple-glow clichés blindly — project already uses violet AI accent; keep brand-consistent).  
2. Shared EntityTable with selection, bulk bar, server paging.  
3. Shared EntityForm sections (Basics, Pricing, Media, SEO…).  
4. Focus mode for Visual builder (collapse app sidebar).  
5. Honest empty/error/loading patterns everywhere.

## Do not do in M1

No visual redesign, no new features — tracked in `checkpoint-m1-implementation-roadmap.md` (M2+).
