# Checkpoint M5 — SectionRegistry Coverage (31 Types)

All 31 canonical types are registered in `SectionRegistry` (`backend`), `shopmind.cms.publishable_section_types`, `publishableSections.ts` (`admin`), and `frontendSectionRegistry` (`storefront`).

| # | Type | Category | Admin Schema Form | Storefront Component | Notes |
|---|---|---|---|---|---|
| 1 | `hero_slider` | hero | Slides array + image picker + CTA + autoplay | `HeroSliderSection` + `HeroSliderClient` | Multi-slide carousel + dots/controls added in M5 |
| 2 | `editorial_hero` | hero | Eyebrow, headline, body, CTAs, media picker | `EditorialHeroSection` | `asymmetric`, `centered`, `split` |
| 3 | `image_text_split` | editorial | Headline, body, media picker, CTA | `ImageTextSplitSection` | `image_left`, `image_right` |
| 4 | `feature_grid` | editorial | Headline + items array | `FeatureGridSection` | `two_up`, `three_up`, `four_up` |
| 5 | `trust_strip` | editorial | Items array | `TrustStripSection` | `three_up`, `four_up` |
| 6 | `rich_text` | editorial | Headline, HTML/text body, blocks array | `RichTextSection` | Safe sanitized HTML + blocks fallback added in M5 |
| 7 | `testimonials` | editorial | Headline + quote/name/role items | `TestimonialsSection` | `grid` + `carousel` variants |
| 8 | `video_feature` | media | Headline + video config | `VideoFeatureSection` | `https?://` video embed |
| 9 | `comparison_matrix` | commerce | Headline, columns, JSON rows, `product_ids` | `ComparisonMatrixSection` | Static table or live catalog `product_slugs` |
| 10 | `faq_accordion` | support | Headline + Q/A items | `FaqAccordionSection` | `single`, `two_column` |
| 11 | `ai_search_banner` | ai | Headline, placeholder, chips | `AiSearchBannerSection` | Submits to `/search?q=...` |
| 12 | `ai_assistant_cta` | ai | Headline, body, CTA | `AiAssistantCtaSection` | `card`, `banner`, `inline` |
| 13 | `ai_recommendation` | ai | Headline, limit | `AiRecommendationSection` | Live AI / featured catalog fallback |
| 14 | `help_order_rail` | support | Headline, subtitle | `HelpOrderRailSection` | Links to `/login` & `/orders/track` |
| 15 | `blog_grid` | content | Headline, limit, `article_slugs` | `BlogGridSection` | Renders `hero_image_path` + `article_slugs` filter |
| 16 | `buying_guide_cards` | content | Headline + items or `buying_guides` source | `BuyingGuideCardsSection` | Live `buying_guide` articles or manual items |
| 17 | `newsletter` | growth | Headline, body, `form_key` | `NewsletterSection` | Submits to CMS form API with live pathname |
| 18 | `contact_form` | support | Headline, `form_key` | `ContactFormSection` | Submits to `contact` CMS form with live pathname |
| 19 | `corporate_rfq_form` | b2b | Headline, `form_key` | `CorporateRfqSection` | CTA to `/corporate` |
| 20 | `promo_banner` | growth | Headline, CTA, media, trio items + image picker | `PromoBannerSection` | `wide`, `compact`, `trio` |
| 21 | `custom_cta` | growth | Headline, body, CTA | `CustomCtaSection` | `banner`, `inline`, `card` |
| 22 | `global_footer_cta` | global | Headline, CTA | `GlobalFooterCtaSection` | Auto-renders in `StorefrontShell` when published |
| 23 | `announcement_bar` | global | Message, links, CTA | `AnnouncementBar` | Auto-renders in `StorefrontShell` when published |
| 24 | `category_grid` | commerce | Headline, subtitle, `category_slugs` | `CategoryGridSection` | Live catalog categories |
| 25 | `product_rail` | commerce | Headline, limit, `data_source` (featured/best/new/cat/brand) | `ProductRailSection` | Live catalog query |
| 26 | `product_grid` | commerce | Headline, limit, `data_source` | `ProductGridSection` | Delegates to live catalog rail |
| 27 | `brand_grid` | commerce | Headline, `brand_slugs` | `BrandGridSection` | Live catalog brands |
| 28 | `brand_spotlight` | commerce | Headline, items | `BrandSpotlightSection` | Manual items or live brands |
| 29 | `flash_deals` | growth | Headline, limit | `FlashDealsSection` | Live promotions active flash campaigns |
| 30 | `countdown_campaign` | growth | Headline | `CountdownCampaignSection` | Live `CountdownTimer` client component |
| 31 | `related_products` | commerce | Headline, limit | `RelatedProductsSection` | Delegates to live catalog rail |

Legacy aliases (`hero`, `banner`, `faq`, `cta`, `editorial`, `featured_categories`, `featured_products`) canonicalize cleanly.
