# Checkpoint M8 — Analytics, Marketing & AI Operations Acceptance

## Analytics & Marketing (`M7PlatformOperationsTest`, Browser `/finance/analytics`, `/growth/loyalty`)
- **Metric Reconciliation**: Verified against isolated order/payment/refund fixtures that `cancelled`, `returned`, `failed`, and `refunded` orders are strictly excluded from `orders_placed_count` and `orders_placed_gmv_minor`, while `recognized_revenue_amount_minor` equals `payments_captured - refunds_posted`.
- **Filters, Comparison & Export**: Date presets, channel selector (`all`, `storefront`, `pos`, `b2b`), prior-period comparison, and `analytics.export`-gated CSV export (`200 text/csv` for authorized roles, `403` for unprivileged roles, audited).
- **Seed Database Honesty**: Live browser confirmed `0` placed orders, `BDT 0.00` GMV/revenue, `1` customer, and accurate empty charts rather than fabricated historical trends.
- **Marketing & Rewards**: Verified persisted `rewards` config (`points_per_100_minor`, `max_redeem_percent_bps`, `referral_reward_points`), loyalty/store-credit account listings, gift card ledger/deactivation, referrals, and strict `marketing_email` consent gating (`422` blocked without consent, disabled UI button, `200` when granted).

## AI Operations Center (`M7PlatformOperationsTest`, `AiIntelligenceTest`, Browser `/ai`)
- **Feature Toggles**: `PATCH /staff/ai/config` (`ai.manage` required; `403` for Support) persists feature switches without altering classic browse/cart/checkout.
- **Honest Provider Availability & Secret Masking**: With no OpenAI or Meilisearch keys in local `.env`, `/ai` and `/ai/providers` honestly report `Sandbox` mode and `Unavailable (No API Key)` / `Unavailable (No Index Key)` without exposing secrets or inventing USD billing costs.
- **Telemetry & Incident Ops**: Recorded usage logs (`10` live `ai.search` rows at `45 ms avg` in dev DB; isolated token totals in test fixtures), search intent logs, catalog AI draft queue, support reply approval queue, and `ai_incidents` workflow (`acknowledged` / `resolved` / `dismissed`).
