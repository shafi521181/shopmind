# Phase 26 — Admin AI Operations, Finance, Analytics & POS

**Date:** 2026-11-16  
**STOP after this phase.**

## Objective

Staff admin interfaces for AI control center, finance operations, business analytics, POS, and review moderation — consuming Phase 19–22 APIs with thin staff list endpoints where directories needed them.

## Permissions (backend authoritative)

| Module | Permissions |
|--------|-------------|
| AI | `ai.view`, `ai.manage` |
| Finance | `finance.view`, `finance.manage`, `finance.reconcile`, `finance.approve`, `finance.export`, `finance.period_close` |
| Analytics | `analytics.view`, `analytics.export` |
| POS | `pos.operate`, `pos.manage` |
| Reviews | `catalog.manage` |

## Routes (admin)

- `/ai/*` — dashboard, providers/modes, usage, conversations, evaluations, approvals/content, search analytics, recommendations, incidents
- `/finance/*` — dashboard, payments, settlements, bank/COD recon, invoices, credit notes, refunds, receivables, chargebacks, liabilities, profitability, maker-checker approvals, reports/export
- `/finance/analytics/*` — overview, sales, products, customers, campaigns, AI performance, exports/rollups
- `/commerce/pos/*` — registers, cashier checkout, shifts, sales/payments, returns, closing/recon
- `/content/reviews/*` — moderation, reporting, analytics

## Rules enforced in UI

- AI provider secrets never rendered — only `api_key_configured` / `key_configured` flags
- Finance screens show service statuses and amounts as returned (no invented balances)
- AI performance analytics use usage logs + evaluation runs only (no synthetic quality scores)
- Maker-checker: finance approvals (`finance.approve`), AI suggestion approve/reject
- Sensitive actions gated by permission checks in UI; Laravel RBAC remains authoritative
- POS closing can optionally call finance POS-shift reconcile when `finance.reconcile` is present

## Staff APIs reused / extended (Phase 26)

- AI: `/staff/ai/config`, `/usage`, `/evaluations`, `/sessions`, `/approvals`, `/recommendations/config`
- Finance: reports, transactions, settlements, invoices, refunds, credit notes, receivables, chargebacks, bank imports, COD remittances, exceptions, approvals, exports
- Analytics: `/staff/analytics/dashboard`, `/definitions`, `/rollups`
- POS: registers, shifts, carts, sales, returns
- Reviews: `/staff/reviews`, `/staff/reviews/analytics`, moderate

## Verification

| Check | Result |
|-------|--------|
| Admin vitest | **17 passed** |
| Admin build | `npm run build` — success |

## Out of scope

Phase 27 (staff/RBAC/security/settings) — delivered separately.
