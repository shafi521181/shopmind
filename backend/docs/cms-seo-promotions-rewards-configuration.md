# CMS, SEO, Promotions & Rewards Configuration

```env
CMS_DEFAULT_LOCALE=en
CMS_REQUIRE_APPROVAL=true
LOYALTY_ENABLED=true
LOYALTY_POINTS_PER_100_MINOR=1
LOYALTY_MAX_REDEEM_BPS=5000
REFERRAL_REWARD_POINTS=100
REFERRAL_MIN_ORDER_MINOR=100000
PROMO_MAX_COMBINED_DISCOUNT_BPS=8000
```

## Promotion stacking

Default: coupons do **not** stack with campaign auto-discounts unless `stackable` / `allow_coupon_stacking` is set. Engine keeps the larger single discount and adds a disclaimer warning.

## Gift cards

Only `code_hash` is stored. Plaintext is returned once on issue.

## CMS safety

Homepage/section content cannot embed authoritative inventory or payment overrides — those keys are stripped on write.
