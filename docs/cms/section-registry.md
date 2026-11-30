# Section Registry (Checkpoint B)

## Purpose

Code-first contract for every CMS section type. The registry drives validation, defaults, layout variants, allowed page types, and schema versioning. Database table `cms_section_schemas` mirrors the registry for admin introspection.

**Source of truth:** `App\Services\Cms\SectionRegistry`  
**Sync command:** `php artisan cms:sync-section-schemas`  
**Sync service:** `App\Services\Cms\CmsSectionSchemaSync`

Frontend renderers (Checkpoint D) and admin section editors (Checkpoint C) must consume these types — they must not invent ad-hoc section shapes.

## Definition shape

Each type exposes:

| Field | Meaning |
|-------|---------|
| `type` | Canonical section type id |
| `version` / `schema_version` | Integer contract version |
| `display_name` | Admin label |
| `category` | Grouping (hero, editorial, commerce, ai, forms, …) |
| `description` | Human summary |
| `config_schema` | JSON-schema-like content contract |
| `default_config` | Default `content` values |
| `layout_variants` | Allowed `layout_variant` strings |
| `default_layout_variant` | Default when omitted |
| `allowed_page_types` | Optional page-type allowlist (`null`/`[]` = any) |
| `required_content_fields` | Soft-required keys (filled from defaults when missing) |
| `data_sources` | Allowed `data_source.type` values |

Validated write payload also includes: `is_enabled`, `visibility`, `layout`, `style`, `data_source`.

## Type aliases (Phase 20 compatibility)

| Alias | Canonical |
|-------|-----------|
| `hero` | `hero_slider` |
| `banner` | `promo_banner` |
| `faq` | `faq_accordion` |
| `cta` | `custom_cta` |
| `editorial` | `rich_text` |
| `featured_categories` | `category_grid` |
| `featured_products` | `product_rail` |

## Registered types (31)

Aligned to Checkpoint A Stitch audit; not all have storefront renderers yet.

### Heroes & editorial

- `hero_slider` — variants: `full_bleed`, `split`, `minimal`
- `editorial_hero` — `asymmetric`, `centered`, `split` (About/Journal/Brand)
- `rich_text` — `prose`, `narrow`, `wide`
- `image_text_split` — `image_left`, `image_right`
- `feature_grid` — `two_up`, `three_up`, `four_up`
- `trust_strip` — `three_up`, `four_up`
- `testimonials` — `carousel`, `grid`
- `video_feature` — `contained`, `full`
- `custom_cta` — `banner`, `inline`, `card`
- `global_footer_cta` — `bar`, `card`
- `announcement_bar` — `utility`

### Catalog / commerce presentation (data from APIs, not CMS price/stock authority)

- `category_grid` — sources: `manual_categories`, `homepage_categories`
- `product_rail` — sources: `manual_products`, `category`, `brand`, `new_arrivals`, `best_sellers`, `featured`, `deals`, `ai_recommendations`
- `product_grid` — sources: `category`, `brand`, `search`, `manual_products`
- `brand_grid` / `brand_spotlight`
- `related_products`
- `comparison_matrix`
- `promo_banner` / `flash_deals` / `countdown_campaign`

### AI & help

- `ai_assistant_cta`
- `ai_recommendation`
- `ai_search_banner` (Help Center)
- `help_order_rail` — source: `customer_recent_orders`
- `faq_accordion`

### Journal / forms

- `blog_grid` / `buying_guide_cards`
- `newsletter` / `contact_form` / `corporate_rfq_form`

## Validation rules

1. Canonicalize type aliases before lookup.
2. Strip commerce-authority keys from `content` and `data_source`: `inventory`, `stock`, `payment`, `price_override`.
3. Reject unknown `layout_variant` when variants are defined.
4. Reject unknown `data_source.type` when sources are defined.
5. Soft mode allows unknown legacy types (preserves Phase 20 rows); strict mode throws `unknown_section_type`.
6. Merge `default_config` under provided content (`array_replace_recursive`).

## Initial CMS rendering priority (Checkpoint D)

1. **About** — `editorial_hero`, `image_text_split`, `feature_grid`, `trust_strip`, `rich_text`, `testimonials`
2. **Journal** — `editorial_hero`, `blog_grid`, `buying_guide_cards`, `newsletter`
3. **Help Center** — `ai_search_banner`, `help_order_rail`, `faq_accordion`, `contact_form`

## What Checkpoint B does *not* do

- No React section renderer components
- No admin drag-and-drop builder UI
- No automatic migration of Design HTML into section rows (seeding is Checkpoint C/D)
