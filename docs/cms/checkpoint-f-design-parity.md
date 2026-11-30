# Checkpoint F — Design Parity

## Reference

`Design/01.Homepage.html` numbered sections 01–14 + header/footer chrome.

## Mapping

| Stitch | CMS / code |
|--------|------------|
| 01 Concierge / promo teaser | `announcement_bar` (page) + chrome announcement |
| 02 Hero | `hero_slider` |
| 03 Categories | `category_grid` |
| 04 Flash sales | `flash_deals` (+ `countdown_campaign`) |
| 05 / 07 / 08 Product rails | `product_rail` data sources |
| 06 Promo trio | `promo_banner` |
| 09 AI picks | `ai_recommendation` (featured fallback) |
| 10 Brands | `brand_grid` |
| 11 AI smart shopping | `ai_assistant_cta` |
| 12 Trust | `feature_grid` / `trust_strip` |
| 13 Testimonials | `testimonials` |
| 14 Journal + newsletter | `blog_grid` + `newsletter` |

## Verification method

- Component reuse of Home* visual language (container-shop, typo-editorial, Warm Ivory)
- Automated registry/data tests
- **No pixel-perfect screenshot claim** in Checkpoint F without browser capture against live published home

## Fallback

Until a published CMS `home` page exists, `/` uses Design `HomePageView` hybrid fixtures via `CmsPageBridge` fallback.
