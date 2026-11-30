import type { ComponentType } from "react";
import type { CmsSection } from "@/types/cms";
import { EditorialHeroSection } from "@/cms/sections/EditorialHeroSection";
import { ImageTextSplitSection } from "@/cms/sections/ImageTextSplitSection";
import { FeatureGridSection } from "@/cms/sections/FeatureGridSection";
import { TrustStripSection } from "@/cms/sections/TrustStripSection";
import { RichTextSection } from "@/cms/sections/RichTextSection";
import { FaqAccordionSection } from "@/cms/sections/FaqAccordionSection";
import { AiSearchBannerSection } from "@/cms/sections/AiSearchBannerSection";
import { HelpOrderRailSection } from "@/cms/sections/HelpOrderRailSection";
import { BlogGridSection } from "@/cms/sections/BlogGridSection";
import { BuyingGuideCardsSection } from "@/cms/sections/BuyingGuideCardsSection";
import { NewsletterSection } from "@/cms/sections/NewsletterSection";
import { ContactFormSection } from "@/cms/sections/ContactFormSection";
import { HeroSliderSection } from "@/cms/sections/HeroSliderSection";
import { PromoBannerSection } from "@/cms/sections/PromoBannerSection";
import { CustomCtaSection } from "@/cms/sections/CustomCtaSection";
import { CategoryGridSection } from "@/cms/sections/CategoryGridSection";
import { ProductRailSection } from "@/cms/sections/ProductRailSection";
import { ProductGridSection } from "@/cms/sections/ProductGridSection";
import { BrandGridSection } from "@/cms/sections/BrandGridSection";
import { BrandSpotlightSection } from "@/cms/sections/BrandSpotlightSection";
import { FlashDealsSection } from "@/cms/sections/FlashDealsSection";
import { CountdownCampaignSection } from "@/cms/sections/CountdownCampaignSection";
import { AiAssistantCtaSection } from "@/cms/sections/AiAssistantCtaSection";
import { AiRecommendationSection } from "@/cms/sections/AiRecommendationSection";
import { RelatedProductsSection } from "@/cms/sections/RelatedProductsSection";
import { ComparisonMatrixSection } from "@/cms/sections/ComparisonMatrixSection";
import { TestimonialsSection } from "@/cms/sections/TestimonialsSection";
import { VideoFeatureSection } from "@/cms/sections/VideoFeatureSection";
import { GlobalFooterCtaSection } from "@/cms/sections/GlobalFooterCtaSection";
import { AnnouncementBarSection } from "@/cms/sections/AnnouncementBarSection";
import { CorporateRfqSection } from "@/cms/sections/CorporateRfqSection";
import { UnsupportedSection } from "@/cms/sections/UnsupportedSection";

export type SectionRendererProps = {
  section: CmsSection;
  locale?: string;
  isPreview?: boolean;
};

export type SectionRegistryEntry = {
  type: string;
  displayName: string;
  status: "implemented" | "reused" | "deferred" | "unsupported";
  // Async server components are allowed for commerce data binding.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Component: ComponentType<SectionRendererProps> | ((props: SectionRendererProps) => Promise<any>);
  notes?: string;
};

const aliases: Record<string, string> = {
  hero: "hero_slider",
  faq: "faq_accordion",
  editorial: "rich_text",
  cta: "custom_cta",
  banner: "promo_banner",
  featured_categories: "category_grid",
  featured_products: "product_rail",
};

export function canonicalizeSectionType(type: string): string {
  return aliases[type] ?? type;
}

export const frontendSectionRegistry: Record<string, SectionRegistryEntry> = {
  hero_slider: {
    type: "hero_slider",
    displayName: "Hero slider",
    status: "implemented",
    Component: HeroSliderSection,
  },
  editorial_hero: {
    type: "editorial_hero",
    displayName: "Editorial hero",
    status: "implemented",
    Component: EditorialHeroSection,
  },
  promo_banner: {
    type: "promo_banner",
    displayName: "Promo banner",
    status: "implemented",
    Component: PromoBannerSection,
  },
  custom_cta: {
    type: "custom_cta",
    displayName: "Custom CTA",
    status: "implemented",
    Component: CustomCtaSection,
  },
  image_text_split: {
    type: "image_text_split",
    displayName: "Image / text split",
    status: "implemented",
    Component: ImageTextSplitSection,
  },
  feature_grid: {
    type: "feature_grid",
    displayName: "Feature grid",
    status: "implemented",
    Component: FeatureGridSection,
  },
  trust_strip: {
    type: "trust_strip",
    displayName: "Trust strip",
    status: "implemented",
    Component: TrustStripSection,
  },
  rich_text: {
    type: "rich_text",
    displayName: "Rich text",
    status: "implemented",
    Component: RichTextSection,
  },
  faq_accordion: {
    type: "faq_accordion",
    displayName: "FAQ accordion",
    status: "implemented",
    Component: FaqAccordionSection,
  },
  ai_search_banner: {
    type: "ai_search_banner",
    displayName: "AI search banner",
    status: "implemented",
    Component: AiSearchBannerSection,
  },
  help_order_rail: {
    type: "help_order_rail",
    displayName: "Help order rail",
    status: "implemented",
    Component: HelpOrderRailSection,
    notes: "Order rows are DOMAIN-owned; CMS supplies labels only.",
  },
  blog_grid: {
    type: "blog_grid",
    displayName: "Blog grid",
    status: "implemented",
    Component: BlogGridSection,
    notes: "Articles from CMS articles API when data_source=latest_articles.",
  },
  buying_guide_cards: {
    type: "buying_guide_cards",
    displayName: "Buying guide cards",
    status: "implemented",
    Component: BuyingGuideCardsSection,
  },
  newsletter: {
    type: "newsletter",
    displayName: "Newsletter",
    status: "implemented",
    Component: NewsletterSection,
  },
  contact_form: {
    type: "contact_form",
    displayName: "Contact form",
    status: "implemented",
    Component: ContactFormSection,
  },
  category_grid: {
    type: "category_grid",
    displayName: "Category grid",
    status: "implemented",
    Component: CategoryGridSection,
    notes: "Categories from catalog API — no CMS copies of category records.",
  },
  product_rail: {
    type: "product_rail",
    displayName: "Product rail",
    status: "implemented",
    Component: ProductRailSection,
    notes: "Prices/stock from catalog — never from CMS JSON.",
  },
  product_grid: {
    type: "product_grid",
    displayName: "Product grid",
    status: "implemented",
    Component: ProductGridSection,
  },
  brand_grid: {
    type: "brand_grid",
    displayName: "Brand grid",
    status: "implemented",
    Component: BrandGridSection,
  },
  brand_spotlight: {
    type: "brand_spotlight",
    displayName: "Brand spotlight",
    status: "implemented",
    Component: BrandSpotlightSection,
  },
  flash_deals: {
    type: "flash_deals",
    displayName: "Flash deals",
    status: "implemented",
    Component: FlashDealsSection,
    notes: "Campaign windows from promotions API; discounts via quote engine.",
  },
  countdown_campaign: {
    type: "countdown_campaign",
    displayName: "Countdown campaign",
    status: "implemented",
    Component: CountdownCampaignSection,
  },
  ai_assistant_cta: {
    type: "ai_assistant_cta",
    displayName: "AI assistant CTA",
    status: "implemented",
    Component: AiAssistantCtaSection,
  },
  ai_recommendation: {
    type: "ai_recommendation",
    displayName: "AI recommendations",
    status: "implemented",
    Component: AiRecommendationSection,
    notes: "Falls back to featured catalog when AI session unavailable.",
  },
  related_products: {
    type: "related_products",
    displayName: "Related products",
    status: "implemented",
    Component: RelatedProductsSection,
  },
  comparison_matrix: {
    type: "comparison_matrix",
    displayName: "Comparison matrix",
    status: "implemented",
    Component: ComparisonMatrixSection,
  },
  testimonials: {
    type: "testimonials",
    displayName: "Testimonials",
    status: "implemented",
    Component: TestimonialsSection,
  },
  video_feature: {
    type: "video_feature",
    displayName: "Video feature",
    status: "implemented",
    Component: VideoFeatureSection,
  },
  global_footer_cta: {
    type: "global_footer_cta",
    displayName: "Global footer CTA",
    status: "implemented",
    Component: GlobalFooterCtaSection,
  },
  announcement_bar: {
    type: "announcement_bar",
    displayName: "Announcement bar",
    status: "implemented",
    Component: AnnouncementBarSection,
  },
  corporate_rfq_form: {
    type: "corporate_rfq_form",
    displayName: "Corporate RFQ",
    status: "implemented",
    Component: CorporateRfqSection,
    notes: "CTA to /corporate; submissions via CMS form corporate_rfq.",
  },
};

export function getSectionEntry(type: string): SectionRegistryEntry {
  const canonical = canonicalizeSectionType(type);
  return (
    frontendSectionRegistry[canonical] ?? {
      type: canonical,
      displayName: canonical,
      status: "unsupported",
      Component: UnsupportedSection,
      notes: "Registered in backend SectionRegistry but not rendered on storefront.",
    }
  );
}

export function listSectionRegistryStatus(): SectionRegistryEntry[] {
  return Object.values(frontendSectionRegistry);
}
