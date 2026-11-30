# Checkpoint M1 → M8 Implementation Roadmap

**Status:** M1 complete; **M2 complete** (design system).  
**Gate:** Do **not** start M3 without explicit owner approval. Do **not** deploy production.

## Priority principles

1. Functionality that unblocks merchandising and content ops  
2. Performance that keeps lists usable as data grows  
3. Real data integration (no fake KPIs, no DesignView surprises)  
4. Preserve transactional commerce outside CMS  
5. RBAC stays backend-enforced

---

## M2 — Premium Admin Design System & Layout

**Goal:** Enterprise visual system aligned to reference direction without sacrificing ShopMind brand rules.

- Design tokens, typography, spacing, table/form primitives  
- Sidebar/header polish; focus mode for builders  
- Shared PageHeader, KpiCard honesty, Empty/Error/Skeleton  
- Entity action patterns (View / Edit / more menu)  
**Exit:** Documented DS + applied shell; no domain feature expansion required.

## M3 — Advanced Data Tables & Performance

**Goal:** Make every major list feel fast and truthful.

- Server-side pagination/sort/filter wired through DataTable  
- Slim list DTOs (drop full variants/sections from indexes)  
- Summary/KPI endpoints  
- Measure p95 staff list &lt; 300ms warm locally; retest at larger seeds  
- Fix SPA navigation perceived lag where feasible  
**Exit:** Products/Orders/Customers/CMS lists server-paged; perf report update.

## M4 — Complete Product Management

**Goal:** Product editor parity with existing DB/API, then approved new fields.

- UI for SEO, featured, compare-at, cost (wire API), weight, specs, attributes, primary media, slug  
- Stock summary from inventory APIs on editor  
- Migrations only for dimensions/warranty/relations/AI after approval  
- Bulk selection bar + real import/export jobs  
**Exit:** Field matrix rows move to PRESENT for all non-MISSING items; new MISSING items scheduled.

## M5 — Complete Visual CMS Page Builder

**Goal:** Owners can manage sections and see results on allowed pages.

- Single primary builder entry (Visual); Form as advanced  
- Seed/manage `home` + bridged marketing pages  
- Publish checklist: draft → approve → publish → storefront preview  
- Clarify DesignView fallback messaging in admin  
- Harden DnD for new sections; revision browser  
- Keep reserved transactional routes locked  
**Exit:** Help/Home/About/Journal published compositions verified in browser.

## M6 — Commerce Operations Modules

**Goal:** Day-2 ops for orders, inventory, CRM.

- Orders: richer directory KPIs, seed/demo orders, bulk fulfill basics  
- Inventory workspaces (queues not ID forms); suppliers UI  
- Customer 360 professional panels (not JSON dumps)  
**Exit:** Ops smoke tests for order → allocate → ship; stock adjust; customer view.

## M7 — Remaining Enterprise Admin Modules

**Goal:** Close finance/growth/AI/admin gaps.

- Finance detail pages + actions  
- Marketing automation real workflows or honest scope cut  
- Loyalty program config  
- Staff profile edit; RBAC polish  
- SEO redirect index; reviews product-centric UX  
**Exit:** Gap matrix updates; no ModulePlaceholder regressions.

## M8 — Full Browser-Based Functional Acceptance

**Goal:** End-to-end acceptance with screenshots and checklists.

- Every sidebar module smoke  
- Product CRUD + publish  
- CMS section controls + storefront render  
- Performance re-baseline  
- GO/NO-GO for production hardening  
**Exit:** Signed acceptance doc; remaining NO-GOs listed.

---

## Suggested sequence rationale

M2 (shell) → M3 (tables/perf) unlocks usable lists → M4 (products) and M5 (CMS) address owner’s loudest pain → M6/M7 deepen ops → M8 proves it.

## Out of scope until approved

- Production deploy  
- Live payment credentials  
- Inventing stock/price/warranty facts  
- Editing `/Design` Stitch sources  
- Marketplace/multi-vendor features
