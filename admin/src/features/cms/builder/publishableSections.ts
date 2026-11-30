/**
 * Must stay aligned with:
 * - backend config shopmind.cms.publishable_section_types
 * - storefront frontendSectionRegistry implemented types
 */
export const PUBLISHABLE_SECTION_TYPES = [
  "hero_slider",
  "editorial_hero",
  "image_text_split",
  "feature_grid",
  "trust_strip",
  "rich_text",
  "faq_accordion",
  "ai_search_banner",
  "help_order_rail",
  "blog_grid",
  "buying_guide_cards",
  "newsletter",
  "contact_form",
  "promo_banner",
  "custom_cta",
  "category_grid",
  "product_rail",
  "product_grid",
  "brand_grid",
  "brand_spotlight",
  "flash_deals",
  "countdown_campaign",
  "ai_assistant_cta",
  "ai_recommendation",
  "related_products",
  "testimonials",
  "announcement_bar",
  "global_footer_cta",
  "video_feature",
  "comparison_matrix",
  "corporate_rfq_form",
] as const;

export type PublishableSectionType = (typeof PUBLISHABLE_SECTION_TYPES)[number];

export function isPublishableSectionType(type: string): boolean {
  return (PUBLISHABLE_SECTION_TYPES as readonly string[]).includes(type);
}

export const SECTION_CATEGORIES: Record<string, string> = {
  hero_slider: "Hero",
  editorial_hero: "Hero",
  image_text_split: "Editorial",
  feature_grid: "Editorial",
  trust_strip: "Editorial",
  rich_text: "Editorial",
  testimonials: "Editorial",
  video_feature: "Editorial",
  comparison_matrix: "Editorial",
  faq_accordion: "Support",
  ai_search_banner: "AI",
  ai_assistant_cta: "AI",
  ai_recommendation: "AI",
  help_order_rail: "Support",
  blog_grid: "Journal",
  buying_guide_cards: "Journal",
  newsletter: "Growth",
  contact_form: "Forms",
  promo_banner: "Growth",
  custom_cta: "Growth",
  global_footer_cta: "Growth",
  announcement_bar: "Chrome",
  category_grid: "Commerce",
  product_rail: "Commerce",
  product_grid: "Commerce",
  brand_grid: "Commerce",
  brand_spotlight: "Commerce",
  flash_deals: "Commerce",
  countdown_campaign: "Commerce",
  related_products: "Commerce",
  corporate_rfq_form: "Forms",
};
