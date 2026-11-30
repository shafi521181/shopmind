# Phase 20 — CMS, SEO, Promotions & Customer Rewards

**Date:** 2026-11-16  
**STOP after this phase.**

## Rules

| Rule | Implementation |
|------|----------------|
| Promotions calculated server-side | `PromotionEngine` + `CartPricingService` |
| CMS cannot modify inventory/payments | Section upsert strips inventory/payment keys |
| Reward balances ledger-backed | loyalty / gift_card / store_credit ledgers |
| Prevent double redemption | Idempotency keys on burn/redeem/debit |
| Financial auditability | `rewards_liability_entries` + promotion applications |
| Avoid misleading discounts | Stacking policy + max combined discount cap + display disclaimer |

## CMS / SEO

- Pages, homepage sections, articles (blog / buying_guide / editorial)
- Draft → review → approve → publish; revisions + rollback
- EN/BN via `locale` + `translation_group`
- SEO metadata + `seo_redirects` + canonical URLs

## Promotions

- Campaigns, rules, coupons, eligibility, usage limits, stacking
- Flash sale approval gate
- Applications recorded on order; reversible for returns

## Rewards

- Loyalty points ledger (earn/burn/expire fields)
- Referrals qualify on min order → points
- Gift cards (hash-only storage; plaintext once)
- Store credit ledger
- Liability journal

## Permissions

`cms.view|manage|publish`, `promotions.manage|approve`, `loyalty.manage`

## Verification (2026-11-16)

| Check | Result |
|-------|--------|
| Migrate | `2026_11_16_051800_enhance_cms_seo_promotions_rewards_phase_20` applied |
| Feature tests | `CmsPromotionsRewardsTest` — 5 passed (CMS workflow/SEO/redirects, stacking+flash approval, ledger idempotency, referral+promo reversal, RBAC) |
| Full suite | **87 passed (564 assertions)** |
| Config | `backend/docs/cms-seo-promotions-rewards-configuration.md` |
| OpenAPI | `backend/docs/openapi-cms-seo-promotions-rewards.yaml` |

**Phase 20 complete. Stop here — do not start Phase 21+.**
