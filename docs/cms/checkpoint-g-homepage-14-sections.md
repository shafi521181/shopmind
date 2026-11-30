# Checkpoint G — Homepage 14 Sections

Source: `Design/01.Homepage.html`  
Seed: `CmsHomepageSeeder` (draft only)

| # | Stitch | CMS key | Type | Data source |
|---|--------|---------|------|-------------|
| 01 | Concierge / promo teaser | `s01_concierge` | announcement_bar | CMS copy |
| 02 | Hero slider | `s02_hero` | hero_slider | CMS |
| 03 | Shop by category | `s03_categories` | category_grid | homepage_categories |
| 04 | Flash sales | `s04_flash` | flash_deals | active_deals |
| 05 | Featured products | `s05_featured` | product_rail | featured |
| 06 | Promo trio | `s06_promo_trio` | promo_banner | CMS |
| 07 | Trending / best sellers | `s07_trending` | product_rail | best_sellers |
| 08 | New arrivals | `s08_new_arrivals` | product_rail | new_arrivals |
| 09 | AI recommended | `s09_ai_picks` | ai_recommendation | AI session + featured fallback |
| 10 | Brands | `s10_brands` | brand_grid | all_brands |
| 11 | AI smart shopping | `s11_ai_cta` | ai_assistant_cta | CMS |
| 12 | Why shop with us | `s12_trust` | trust_strip | CMS |
| 13 | Testimonials | `s13_testimonials` | testimonials | CMS |
| 14 | Journal + newsletter | `s14_journal` + `s14b_newsletter` | blog_grid + newsletter | articles + form |
| + | Final CTA | `s15_final_cta` | custom_cta | CMS |

## Publication checklist (manual)

1. `php artisan db:seed --class=CmsHomepageSeeder`
2. Open Admin visual builder for `home`
3. Confirm rails return live catalog data
4. Preview token review on desktop + mobile
5. Submit → approve → publish
6. Confirm `/` uses PageRenderer (`data-cms-source=cms`)
7. Confirm draft edits after publish do not leak (snapshot)

**Never auto-publish from seed.**
