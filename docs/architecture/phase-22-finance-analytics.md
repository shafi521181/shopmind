# Phase 22 — Finance, Reconciliation & Business Analytics

**Date:** 2026-11-16  
**STOP after this phase.**

## Money distinctions (do not mix)

| Concept | Authoritative source | Not the same as |
|---------|----------------------|-----------------|
| Orders placed | `orders` (non-cancelled) | Revenue |
| Payments captured | `payment_transactions` capture/posted | Settlement |
| Settlements received | `payment_settlements.net_amount_minor` | Capture |
| Recognized revenue | Config `finance.recognized_revenue_basis` (default = captures) | GMV |

## Finance controls

1. Payment transaction reporting  
2. Gateway settlement imports (idempotent)  
3. Bank statement import + auto-match (account numbers masked)  
4. COD remittance reconciliation  
5. Invoices + credit notes (approval-gated)  
6. Corporate receivables + aging  
7. Refund finance in payment reports  
8. Chargeback tracking + exception workflow  
9. POS register recon promoted to finance records  
10–12. Gift card / store credit / loyalty liability snapshot  
13. Cost & profitability (uses `product_variants.cost_amount_minor` only — never invents COGS)  
14. Financial approvals  
15. Period-close controls (Asia/Dhaka `YYYY-MM`)  
16. Permission-gated masked exports  

## Analytics

17–26. Dashboard metrics with definitions registry (`MetricDefinitions`), rollup job, channel filters (`storefront|b2b|pos`), search/AI/support/B2B/POS slices.

## Permissions

`finance.view|manage|reconcile|approve|export|period_close|credit`  
`analytics.view|export`

## Assumptions & limitations

- Default recognized revenue is **cash-capture proxy**, not full accrual GAAP.  
- Inventory turnover is a **proxy** (units sold / avg on_hand).  
- Gross profit incomplete when variant cost missing.  
- AI recommendation metric counts recommendation rows unless clickstream joins exist.  
- Exports strip PAN/CVV-like fields and mask bank accounts.

## Verification (2026-11-16)

| Check | Result |
|-------|--------|
| Migrate | `2026_11_16_052000_enhance_finance_analytics_phase_22` applied |
| Feature tests | `FinanceAnalyticsPhase22Test` — 2 passed (settlement/bank/exceptions/period-close/export+masking+RBAC; credit notes/AR/liabilities/POS recon/analytics rollup/chargebacks) |
| Full suite | **92 passed (711 assertions)** |
| Metric defs | `docs/architecture/metric-definitions.md` |
| Config | `backend/docs/finance-analytics-configuration.md` |
| OpenAPI | `backend/docs/openapi-finance-analytics.yaml` |

**Phase 22 complete. Stop here — do not start Phase 23+.**
