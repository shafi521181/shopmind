# Checkpoint M6 — Promotions & Coupons

## Implemented & Verified

- **Backend (`PromotionController` + `CouponAdminService` + `CampaignService` + `PromotionEngine`):**
  - Coupons: `show`, `update`, `toggle` (`POST .../toggle`), `bulk-status` (`POST .../bulk-status` with partial failure reporting), `q` search + `sort`/`dir`/`per_page`.
  - Validation: rejects duplicate `code` (`422 coupon_code_taken`), rejects `percent_off > 100` (`422 invalid_discount`), validates `ends_at >= starts_at`.
  - Campaigns: `updateCampaign`, `pauseCampaign`, server search/sort/pagination on `indexCampaigns`.
  - `PromotionEngine::quote()`: enforces `Coupon.eligibility.user_ids` + stacking caps cleanly without trusting client totals.
- **Admin UI (`CouponsPage`, `CampaignDashboardPage`, `CampaignBuilderPage`):**
  - `CouponsPage`: server table, full create form (limits, campaign link, dates, stackable, requires_approval), View/Edit drawer with recent redemptions, Enable/Disable toggle, Approve button, bulk enable/disable bar.
  - `CampaignDashboardPage`: server table + Pause action. `CampaignBuilderPage`: now supports editing existing campaigns as well as creating drafts.
