# Checkpoint M7 — Marketing & Growth Operations

## Implemented Capabilities
- **Rewards Configuration (`GET/PATCH /api/v1/staff/rewards/config`)**: Persisted in `settings` (`group = 'rewards'`) for `loyalty_enabled`, `points_per_100_minor`, `max_redeem_percent_bps`, `points_expire_days`, `referral_reward_points`, and `referral_min_order_minor` (`RewardsController.php`, `LoyaltyPage.tsx`).
- **Loyalty & Store Credit Directories**: Server-paginated `GET /staff/rewards/loyalty/accounts` and `GET /staff/rewards/store-credit/accounts` with customer name/email eager loading, alongside idempotent manual earn/credit forms.
- **Gift Cards**: Paginated directory (`code_prefix`, recipient user), `GET /staff/rewards/gift-cards/{giftCard}/ledger` inspection drawer, and `POST /staff/rewards/gift-cards/{giftCard}/deactivate` (`disabled` status, audited). Plaintext codes remain one-time on issue only.
- **Referrals**: Paginated `GET /staff/rewards/referrals` eager-loading `referrer` and `referee` users with `reward_status` and search filters (`ReferralsPage.tsx`).
- **Abandoned Cart Recovery (Consent-Gated)**:
  - Additive columns on `carts`: `recovery_status`, `recovery_attempts`, `last_recovery_sent_at`, `recovered_at`.
  - `GET /staff/rewards/abandoned-carts` computes cart `subtotal_amount_minor` and resolves latest `ConsentRecord` (`purpose = 'marketing_email'`).
  - `POST /staff/rewards/abandoned-carts/{cart}/recovery` blocks `422` unless the user holds `marketing_email` consent (`status = 'granted'`), and `AbandonedCartsPage.tsx` disables the recovery button for non-consented or guest carts. No external email/SMS provider calls are fabricated.
- **Promotions Parity**: `FlashSalesPage`, `AutomationPage` (structured M6 quote simulator & reversal confirmation dialog), and `MarketingAnalyticsPage` (server `meta.total` counts + campaign discount metrics).
