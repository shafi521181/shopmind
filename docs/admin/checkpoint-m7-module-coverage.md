# Checkpoint M7 — Enterprise Module & Route Coverage Matrix

## Audit Summary
All 17 top-level Admin modules and ~120 routes defined in `admin/src/routes/index.tsx` were audited for M7 completion, M2 design consistency, M3 table pagination, RBAC protection, API contract parity, and elimination of raw `<pre>` JSON stubs.

## 17 Top-Level Admin Module Status

| # | Module | Key Routes | Status | Notes |
|---|--------|------------|--------|-------|
| 1 | Executive Overview | `/` | VERIFIED | Fixed metric keys (`orders_placed_count`, `orders_placed_gmv_minor`, `payments_captured_amount_minor`, `recognized_revenue_amount_minor`) and `/staff/tickets` endpoint + paginator meta totals. |
| 2 | Catalog PIM | `/commerce/catalog/*` | VERIFIED | M4 complete; Media Library N+1 eliminated in M7 (`GET /staff/catalog/media` + metadata editing). |
| 3 | Inventory & Procurement | `/commerce/inventory/*` | VERIFIED | M6 complete; operational alerts integrated with live notification bell. |
| 4 | Orders & Fulfillment | `/commerce/orders/*` | VERIFIED | M6 complete; status exclusions propagated to Analytics. |
| 5 | POS Retail | `/commerce/pos/*` | VERIFIED | Added server pagination on Shifts/Sales, itemized cart table, receipt modal, and structured POS return (`pos_shift_id`, `type`, `lines`). |
| 6 | Customers CRM | `/customers/*` | VERIFIED | M6 complete; consent records (`marketing_email`) enforced by Abandoned Cart recovery. |
| 7 | Support Desk | `/customers/support/*` | VERIFIED | Added server pagination & status filter refresh on `TicketDirectoryPage`. |
| 8 | B2B & Quotations | `/customers/b2b/*` | VERIFIED | Added company status/terms edit, `finance.credit` credit limit controls, and structured `ReceivablesPage` KPIs. |
| 9 | Promotions & Growth | `/growth/promotions/*` | VERIFIED | Added server pagination, Flash Sale controls, Quote Simulator & Reversal confirm dialog, Marketing Analytics server totals, and consent-gated Abandoned Carts. |
| 10 | Loyalty & Rewards | `/growth/loyalty/*` | VERIFIED | Added persisted `rewards` config editor, loyalty & store-credit account tables, referral filters/relations, and Gift Card ledger/deactivate. |
| 11 | AI Operations Center | `/ai/*` | VERIFIED | Fixed field mismatches, added `GET/PATCH /staff/ai/config` feature toggles, usage summary, catalog drafts, search intents, and incident workflow. |
| 12 | Visual CMS | `/content/cms/*` | VERIFIED | M5 preserved; CMS Media Library & SEO Operations upgraded in M7. |
| 13 | Reviews Moderation | `/content/reviews/*` | VERIFIED | Added server pagination, product filter, moderation notes, and moderation event history drawer. |
| 14 | Finance & Reconciliation | `/finance/*` | VERIFIED | M6 complete. |
| 15 | Analytics & Reporting | `/finance/analytics/*` | VERIFIED | Full date/channel/comparison toolbar, SVG trend & breakdown charts, CSV export, formulas table, and job run log. |
| 16 | Staff & RBAC Governance | `/admin/users/*` | VERIFIED | Replaced all `<pre>` stubs; unified `User::hasPermission()`, added privilege-escalation & last-admin guards, staff profile editor + activity log. |
| 17 | System Settings, Security, Notifications & Audit | `/admin/settings/*` | VERIFIED | Structured Store/Commerce/SEO/Privacy forms, channel readiness, notification delivery logs, system health probes, audit diff drawer, webhook CRUD/rotate. |
