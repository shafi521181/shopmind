# Phase 25 — Admin CRM, Growth, Content & Corporate Operations

**Date:** 2026-11-16  
**STOP after this phase.**

## Objective

Staff admin modules for CRM/support, marketing/loyalty, CMS/SEO, and B2B quotations — consuming Phase 18–21 APIs with thin staff list endpoints where directories required them.

## Permissions (backend authoritative)

| Module | Permissions |
|--------|-------------|
| CRM | `crm.view`, `crm.manage` |
| Support / inbox | `tickets.manage` |
| Promotions | `promotions.manage`, `promotions.approve` |
| Loyalty / gift / referrals | `loyalty.manage` |
| CMS | `cms.manage`, `cms.publish` |
| B2B | `b2b.view`, `b2b.manage`, `b2b.quote_approve` |
| Receivables | `finance.view` (report) |

## Routes (admin)

- `/customers` — directory, segments, inbox, 360 (`/:customerId`)
- `/customers/support` — tickets
- `/customers/b2b` — accounts, RFQs, quotations, pricing, receivables
- `/growth/promotions/*` — campaigns, builder, coupons, flash, automation, abandoned, analytics
- `/growth/loyalty/*` — loyalty, referrals, gift cards
- `/content/cms/*` — pages, homepage, section builder, articles, media, SEO, localization

## Added staff list APIs

- `GET /staff/crm/customers`
- `GET /staff/conversations`, staff ticket show/list/reply aliases
- `GET /staff/promotions/campaigns`, `.../{id}`, `GET /staff/promotions/coupons`
- `GET /staff/cms/pages`, `.../{page}`, `GET /staff/cms/articles`, `.../{article}`
- `GET /staff/rewards/gift-cards`, `/referrals`, `/abandoned-carts`

## Rules enforced in UI

- Approval actions gated (`promotions.approve`, `cms.publish`, `b2b.quote_approve`)
- Marketing consent recorded explicitly; campaign builder stores `requires_marketing_consent` in eligibility
- CMS sections limited to allowlisted types (no custom code execution)
- Draft / review / publish workflows use ConfirmDialog + explicit statuses
- Gift card plaintext shown once at issue

## Verification

| Check | Result |
|-------|--------|
| Admin vitest | **12 passed** |
| Admin build | `npm run build` — success |

## Out of scope

Phase 26+ (POS admin deep UI, finance ops console, AI ops console, user admin, etc.).
