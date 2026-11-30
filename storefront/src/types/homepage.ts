import type { ProductCardModel } from "@/types/commerce";

export type DataSourceKind = "fixture" | "api";

export type HomepageCategory = {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  href: string;
  imageUrl: string;
  imageAlt: string;
  featured?: boolean;
  /** Soft label only — never invent inventory counts */
  pieceLabel?: string;
};

export type HomepageCampaign = {
  id: string;
  title: string;
  description: string;
  href: string;
  imageUrl: string;
  imageAlt: string;
  /** Only labels verified in fixture/CMS — never invent % off or deadlines */
  badgeLabel?: string;
};

/** Homepage vault / flash rail — products are catalog cards; countdown only when timedFlash. */
export type HomepageVaultDeals = {
  eyebrow: string;
  title: string;
  ctaLabel: string;
  ctaHref: string;
  /** ISO8601 campaign ends_at from promotions API — never fabricated */
  endsAt?: string | null;
  /** True only when endsAt belongs to an active timed flash campaign */
  timedFlash: boolean;
  products: ProductCardModel[];
  autoplay?: boolean;
  showArrows?: boolean;
};

export type HomepagePromoBanner = {
  id: string;
  eyebrow: string;
  title: string;
  description?: string;
  href: string;
  ctaLabel: string;
  imageUrl: string;
  imageAlt: string;
  /** Dominant = 2-col campaign; supporting = stacked side cards */
  layout: "dominant" | "supporting";
};

export type HomepageTrustPoint = {
  id: string;
  title: string;
  description: string;
  icon?: "bolt" | "shield" | "verified" | "return";
};

export type HomepageAiPrompt = {
  id: string;
  label: string;
  href: string;
};

export type HomepageHeroSlide = {
  id: string;
  eyebrow?: string;
  title: string;
  titleEmphasis?: string;
  description?: string;
  imageUrl: string;
  imageAlt: string;
  primaryCta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  volumeLabel?: string;
};

export type HomepageHeroContent = {
  eyebrow: string;
  title: string;
  titleEmphasis: string;
  description: string;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  imageUrl: string;
  imageAlt: string;
  volumeLabel?: string;
  /** CMS hero_slider slides — when present, HomeHero rotates these images. */
  slides?: HomepageHeroSlide[];
  autoplay?: boolean;
  intervalMs?: number;
};

export type HomepagePromoTeaser = {
  badge: string;
  message: string;
  ctaLabel: string;
  ctaHref: string;
  /** Soft ops hint — no invented same-day SLA */
  deliveryHint?: string;
};

export type HomepageBrandTile = {
  id: string;
  name: string;
  tagline: string;
  href: string;
};

export type HomepageTestimonial = {
  id: string;
  quote: string;
  name: string;
  location: string;
  /** Optional product thumb — no star scores */
  imageUrl?: string;
  imageAlt?: string;
};

export type HomepageJournalArticle = {
  id: string;
  category: string;
  title: string;
  excerpt: string;
  href: string;
  imageUrl: string;
  imageAlt: string;
};

export type HomepageNewsletter = {
  eyebrow: string;
  title: string;
  description: string;
  privacyNote: string;
};

export type HomepageNewArrivals = {
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  imageAlt: string;
  products: ProductCardModel[];
};

export type HomepagePayload = {
  source: DataSourceKind;
  generatedAt: string;
  promoTeaser: HomepagePromoTeaser;
  hero: HomepageHeroContent;
  categories: HomepageCategory[];
  featuredProducts: ProductCardModel[];
  trendingProducts: ProductCardModel[];
  newArrivals: HomepageNewArrivals;
  /** @deprecated Prefer vaultDeals for product flash rail */
  campaigns: HomepageCampaign[];
  vaultDeals: HomepageVaultDeals | null;
  promoBanners: HomepagePromoBanner[];
  brands: HomepageBrandTile[];
  aiPrompts: HomepageAiPrompt[];
  aiProducts: ProductCardModel[];
  trustPoints: HomepageTrustPoint[];
  testimonials: HomepageTestimonial[];
  journalArticles: HomepageJournalArticle[];
  newsletter: HomepageNewsletter;
  finalCta: {
    title: string;
    description: string;
    primaryCta: { label: string; href: string };
    secondaryCta: { label: string; href: string };
  };
};
