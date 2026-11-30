# Checkpoint E — Section Coverage Matrix

**Counts (2026-11-17):** Backend registry **31** types · Storefront renderers **15** · Publishable allowlist **15** · Deferred (blocked from publish when enabled) **16**

Align sources:

- Backend: `App\Services\Cms\SectionRegistry`
- Storefront: `storefront/src/cms/section-registry.tsx`
- Allowlist: `config/shopmind.php` → `cms.publishable_section_types`
- Admin library filter: `admin/.../publishableSections.ts`

## Publishable (storefront renderer + allowlist)

| Type | Schema | Admin editor | Storefront renderer | Variants | Dynamic sources | Tests |
|------|--------|--------------|---------------------|----------|-----------------|-------|
| hero_slider | Y | Schema form | HeroSliderSection | full_bleed, split, minimal | — | CMS + registry |
| editorial_hero | Y | Schema form | EditorialHeroSection | asymmetric, centered, split | — | D pages |
| image_text_split | Y | Schema form | ImageTextSplitSection | image_left, image_right | — | D About |
| feature_grid | Y | Schema form | FeatureGridSection | two/three/four_up | — | D About |
| trust_strip | Y | Schema form | TrustStripSection | three/four_up | — | D |
| rich_text | Y | Schema form | RichTextSection | prose, narrow, wide | — | D |
| faq_accordion | Y | Schema form | FaqAccordionSection | single, two_column | — | D Help |
| ai_search_banner | Y | Schema form | AiSearchBannerSection | centered | — | D Help |
| help_order_rail | Y | Schema form | HelpOrderRailSection | dual, list | customer_recent_orders | D Help |
| blog_grid | Y | Schema form | BlogGridSection | two/three_up | latest_articles, manual | D Journal |
| buying_guide_cards | Y | Schema form | BuyingGuideCardsSection | three_up | buying_guides, manual | D Journal |
| newsletter | Y | Schema form | NewsletterSection | inline, card | form | D |
| contact_form | Y | Schema form | ContactFormSection | split, stacked | form | D |
| promo_banner | Y | Schema form | PromoBannerSection | wide, compact, trio | none, campaign | E + publish gate |
| custom_cta | Y | Schema form | CustomCtaSection | banner, inline, card | — | E + publish gate |

## Deferred (schema + admin schemas exist; no public renderer → publish blocked if enabled)

| Type | Category | Notes |
|------|----------|-------|
| category_grid | Commerce | Homepage priority for Checkpoint F |
| product_rail | Commerce | Featured / new arrivals / best sellers |
| product_grid | Commerce | PLP-adjacent; keep classic shop |
| brand_grid | Commerce | Brands index |
| brand_spotlight | Commerce | Brand landing |
| flash_deals | Commerce | Deals page |
| ai_assistant_cta | AI | Distinct from custom_cta |
| ai_recommendation | AI | Needs commerce API binding |
| corporate_rfq_form | Forms | B2B adjacent |
| related_products | Commerce | PDP adjacent |
| comparison_matrix | Editorial | Brand compare |
| testimonials | Editorial | About enhancement |
| video_feature | Media | Media URL only |
| countdown_campaign | Growth | Campaign clock |
| global_footer_cta | Global | Prefer global section attach |
| announcement_bar | Global | Prefer nav/global chrome |

## Builder policy

- Section library **only** offers publishable types.
- `CmsPageService::assertPublishableSections` rejects publish of enabled deferred types (`cms_unpublishable_sections`).
- Existing draft pages may still contain deferred sections; disable or remove before publish.
