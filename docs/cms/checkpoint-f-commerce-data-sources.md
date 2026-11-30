# Checkpoint F — Commerce Data Sources

Resolver: `storefront/src/cms/commerce-data.ts`

| Section | data_source.type | API | Notes |
|---------|------------------|-----|-------|
| product_rail / product_grid / related_products | featured | `GET /catalog/products?featured=1&sort=featured` | Published products only |
| | new_arrivals | `sort=newest` | |
| | best_sellers | featured sort (sales analytics not separate yet) | Documented approximation |
| | category / brand | listing filters | Slugs from CMS config |
| | manual_products | search by slug | CMS stores IDs/slugs only |
| category_grid | homepage_categories / manual | `GET /catalog/categories` | Optional slug filter |
| brand_grid / brand_spotlight | brands list | `GET /catalog/brands` | Optional slug filter |
| flash_deals / countdown | active campaigns | `GET /promotions/campaigns/active` | No discount amounts invented |

**Never stored in CMS JSON:** authoritative price, stock, discount amounts.
