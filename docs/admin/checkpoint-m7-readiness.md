# Checkpoint M7 — Readiness

## M6 Exit Criteria

- [x] Orders & Fulfillment (detail workspace, internal notes, packing slip, delivery confirm, payment RBAC & state guards, return IDOR guard)
- [x] Customers CRM (masked directory + export, 360° addresses/notes/tags/suspend/orders, valid consent purposes, segmentation fix)
- [x] Categories (`?light=1`, `?paginated=1`, SEO, cycle & product-delete protection, edit drawer, bulk visibility)
- [x] Brands (View/Edit drawer, logo/website/SEO, duplicate name guard, product-delete protection, bulk visibility)
- [x] Attributes & Groups (`attribute_groups`, input types, option ID preservation, product editor integration)
- [x] Inventory & Warehouses (balances resource with SKU/product/available, variant lookup, warehouse edit drawer, adjustments list, CSV export)
- [x] Suppliers (directory, profile/edit drawer, contact/terms/notes, variant association sync)
- [x] Promotions & Coupons (server table, full create/edit drawer, enable/disable, bulk status, discount/date/eligibility guards)
- [x] Finance Read-Only Details (transactions/settlements/invoices/refunds/chargebacks/reconciliation detail drawers + secret masking + export fix)
- [x] Tests + Benchmark + Browser Acceptance + Docs complete

## Deferred / Recommended for Later Phases (Do NOT Start M7 Without Approval)

1. Live SSLCommerz / bKash production gateway adapters (explicitly outside M6)
2. External courier carrier webhook / live rate integrations beyond existing adapter hooks
3. Code-splitting non-CMS Commerce/Finance routes to bring `index` chunk below 500 kB
4. Browser verification of populated Finance/Order rows on a DB with seeded orders/transactions (live seed DB had 0 orders/transactions; covered by isolated Laravel feature tests instead)

## STOP

**Do not start M7 without explicit user approval. Do not deploy.**
