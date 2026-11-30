# Checkpoint D — Section Component Mapping

Backend registry: **31** types (`SectionRegistry`).  
Frontend Checkpoint D: **12 implemented**, remainder **deferred** (preview shows unsupported notice; public hides).

## Implemented (rollout)

| Type | Component | Layout variants used |
|------|-----------|----------------------|
| `editorial_hero` | `EditorialHeroSection` | asymmetric, centered, split |
| `image_text_split` | `ImageTextSplitSection` | image_left, image_right |
| `feature_grid` | `FeatureGridSection` | two_up, three_up, four_up |
| `trust_strip` | `TrustStripSection` | three_up, four_up |
| `rich_text` | `RichTextSection` | prose, narrow, wide |
| `faq_accordion` | `FaqAccordionSection` | single, two_column |
| `ai_search_banner` | `AiSearchBannerSection` | centered |
| `help_order_rail` | `HelpOrderRailSection` | labels only; Orders DOMAIN |
| `blog_grid` | `BlogGridSection` | two_up, three_up + articles API |
| `buying_guide_cards` | `BuyingGuideCardsSection` | three_up |
| `newsletter` | `NewsletterSection` | form submit API |
| `contact_form` | `ContactFormSection` | form submit API |

## Aliases

`hero`→`hero_slider` (deferred), `faq`→`faq_accordion`, `editorial`→`rich_text`, etc. (see `canonicalizeSectionType`).

## Deferred (not claimed complete)

`hero_slider`, `category_grid`, `product_rail`, `product_grid`, `brand_grid`, `brand_spotlight`, `promo_banner`, `flash_deals`, `countdown_campaign`, `ai_assistant_cta`, `ai_recommendation`, `related_products`, `comparison_matrix`, `testimonials`, `video_feature`, `custom_cta`, `global_footer_cta`, `announcement_bar`, `corporate_rfq_form`

## Unsupported handling

`UnsupportedSection`: renders **nothing** publicly; in preview shows an explicit dashed notice (no misleading substitute UI).
