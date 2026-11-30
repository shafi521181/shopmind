# SF-1 CMS

## Homepage

`GET /cms/pages/home` is published. The storefront renders that page. Product sections resolve as follows:

| Section | Source | Result in dev |
|---|---|---|
| Categories | `homepage_categories` | Live categories, including the stored description “Fictional category for development.” |
| Limited-Time Finds | active campaigns plus `on_sale=1` products | Linen shirt and M4 widget |
| Featured picks | `featured=1` | Live featured products, including Lumina Acoustic Wireless |
| What Everyone’s Loving | `best_sellers` | Empty. No sales rank. |
| Just Landed | `sort=newest` | Live newest products |
| Selected for You | `/ai/recommend` | Empty. Copy says featured products are not substituted. |
| Brands | brand directory | Fixture Audio, Fixture Home, Fixture Studio (those are the stored brand names) |
| Journal | `GET /cms/articles` | “No published articles yet.” |
| Testimonials | hidden unless `data_source.type` is `product_reviews` | Not shown |

## Journal

There is no published CMS page `journal` (404). The index lists `GET /cms/articles` or the empty state. A missing slug is `notFound()`, not a design article.

## FAQ

No CMS page `faq` (404). The page calls `GET /kb/search`. The dev response is `[]`, so the page says “No published FAQ articles yet.”

## Corporate

No CMS page `corporate` (404). The RFQ form remains. If `corporate_rfq` is missing, the submit handler returns a failure and does not mint a local reference.

## Gaps

- Help center, about, and contact still use their design views. They were not product listings.
- Homepage promo tiles are CMS seed copy with placeholder images.
- A global announcement still says “Complimentary climate-controlled delivery on orders over ৳5,000”. That string is published content, not a shipping rule verified here.
