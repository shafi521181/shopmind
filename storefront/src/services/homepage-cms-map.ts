import { asCta, contentArray, contentString, filterPublicSections } from "@/cms/section-utils";
import { apiAssetUrl } from "@/lib/mappers/catalog";
import { isSafeHtmlUrl } from "@/lib/safe-html";
import type { CmsSection } from "@/types/cms";
import type { ProductCardModel } from "@/types/commerce";
import type {
  HomepageHeroContent,
  HomepageHeroSlide,
  HomepagePayload,
  HomepagePromoBanner,
  HomepagePromoTeaser,
  HomepageTestimonial,
  HomepageTrustPoint,
} from "@/types/homepage";

function safeHref(raw: string | undefined, fallback = "/shop"): string {
  if (!raw) return fallback;
  return isSafeHtmlUrl(raw, "href") ? raw : fallback;
}

function safeImage(raw: string | undefined | null, fallback = "/placeholders/product.svg"): string {
  if (!raw) return fallback;
  if (!isSafeHtmlUrl(raw, "src") && !raw.startsWith("/")) return fallback;
  return apiAssetUrl(raw) || fallback;
}

function sectionByType(sections: CmsSection[], type: string): CmsSection | undefined {
  return sections.find((s) => s.type === type);
}

function splitHeadline(
  headline: string,
  fallbackTitle: string,
  fallbackEmphasis: string,
  options?: { keepFallbackEmphasis?: boolean },
) {
  const parts = headline ? headline.split(/[.!?]/).filter(Boolean) : [];
  const remainder = parts.slice(1).join(". ").trim();
  return {
    title: parts[0]?.trim() || fallbackTitle,
    titleEmphasis:
      remainder ||
      (options?.keepFallbackEmphasis === false ? "" : fallbackEmphasis),
  };
}

function mapHeroSlides(
  section: CmsSection,
  base: HomepageHeroContent,
): HomepageHeroSlide[] {
  const c = section.content ?? {};
  const topEyebrow = contentString(c, "eyebrow") || base.eyebrow;
  const topHeadline = contentString(c, "headline");
  const topBody = contentString(c, "subheadline") || contentString(c, "body") || base.description;
  const topCta = asCta(c.cta);
  const topMedia =
    c.media && typeof c.media === "object" ? (c.media as { url?: string; alt?: string }) : null;
  const topImage =
    (typeof c.imageUrl === "string" && c.imageUrl) || topMedia?.url || base.imageUrl;
  const topAlt =
    (typeof c.imageAlt === "string" && c.imageAlt) || topMedia?.alt || base.imageAlt;
  const rawSlides = contentArray<Record<string, unknown>>(c, "slides");

  const mapped = rawSlides
    .map((raw, index) => {
      const media =
        raw.media && typeof raw.media === "object"
          ? (raw.media as { url?: string; alt?: string })
          : null;
      const imageUrl =
        (typeof raw.imageUrl === "string" && raw.imageUrl) || media?.url || undefined;
      if (!imageUrl) return null;
      const headline =
        (typeof raw.headline === "string" && raw.headline) ||
        (typeof raw.title === "string" && raw.title) ||
        topHeadline ||
        `${base.title} ${base.titleEmphasis}`.trim();
      const { title, titleEmphasis } = splitHeadline(headline, base.title, base.titleEmphasis, {
        keepFallbackEmphasis: false,
      });
      const slideCta = asCta(raw.cta) ?? topCta;
      const secondary =
        raw.secondary_cta && typeof raw.secondary_cta === "object"
          ? asCta(raw.secondary_cta)
          : undefined;
      return {
        id: String(raw.id ?? `hero-slide-${index}`),
        eyebrow: (typeof raw.eyebrow === "string" && raw.eyebrow) || topEyebrow,
        title,
        titleEmphasis,
        description:
          (typeof raw.body === "string" && raw.body) ||
          (typeof raw.subheadline === "string" && raw.subheadline) ||
          (typeof raw.description === "string" && raw.description) ||
          topBody,
        imageUrl: safeImage(imageUrl, base.imageUrl),
        imageAlt:
          (typeof raw.imageAlt === "string" && raw.imageAlt) ||
          media?.alt ||
          title ||
          topAlt,
        primaryCta: slideCta
          ? { label: slideCta.label || base.primaryCta.label, href: safeHref(slideCta.href, base.primaryCta.href) }
          : base.primaryCta,
        secondaryCta: secondary
          ? {
              label: secondary.label || base.secondaryCta.label,
              href: safeHref(secondary.href, base.secondaryCta.href),
            }
          : base.secondaryCta,
        volumeLabel:
          (typeof raw.volumeLabel === "string" && raw.volumeLabel) || base.volumeLabel,
      } satisfies HomepageHeroSlide;
    })
    .filter((slide): slide is HomepageHeroSlide => slide !== null);

  if (mapped.length > 0) return mapped;

  const { title, titleEmphasis } = splitHeadline(
    topHeadline || `${base.title} ${base.titleEmphasis}`.trim(),
    base.title,
    base.titleEmphasis,
  );
  return [
    {
      id: "hero-slide-0",
      eyebrow: topEyebrow,
      title,
      titleEmphasis,
      description: topBody,
      imageUrl: safeImage(topImage, base.imageUrl),
      imageAlt: topAlt,
      primaryCta: {
        label: topCta?.label || base.primaryCta.label,
        href: safeHref(topCta?.href, base.primaryCta.href),
      },
      secondaryCta: base.secondaryCta,
      volumeLabel: base.volumeLabel,
    },
  ];
}

function mapHero(section: CmsSection | undefined, base: HomepageHeroContent): HomepageHeroContent {
  if (!section) return base;
  const c = section.content ?? {};
  const slides = mapHeroSlides(section, base);
  const first = slides[0]!;
  const autoplayExplicitOff =
    c.autoplay === false || c.autoplay === 0 || c.autoplay === "false";
  const autoplayExplicitOn =
    c.autoplay === true || c.autoplay === 1 || c.autoplay === "true";
  // Multi-slide heroes autoplay by default unless CMS turns it off.
  const autoplay = autoplayExplicitOff
    ? false
    : autoplayExplicitOn || slides.length > 1;
  const intervalMs =
    typeof c.interval_ms === "number" && c.interval_ms > 0
      ? c.interval_ms
      : typeof c.intervalMs === "number" && c.intervalMs > 0
        ? c.intervalMs
        : 6000;

  return {
    ...base,
    eyebrow: first.eyebrow || base.eyebrow,
    title: first.title || base.title,
    titleEmphasis: first.titleEmphasis || base.titleEmphasis,
    description: first.description || base.description,
    primaryCta: first.primaryCta || base.primaryCta,
    secondaryCta: first.secondaryCta || base.secondaryCta,
    imageUrl: first.imageUrl,
    imageAlt: first.imageAlt,
    volumeLabel: first.volumeLabel || base.volumeLabel,
    slides,
    autoplay,
    intervalMs,
  };
}

function mapPromoTeaser(section: CmsSection | undefined, base: HomepagePromoTeaser): HomepagePromoTeaser {
  if (!section) return base;
  const c = section.content ?? {};
  const cta = asCta(c.cta);
  return {
    badge: contentString(c, "badge") || base.badge,
    message: contentString(c, "message") || base.message,
    ctaLabel: cta?.label || base.ctaLabel,
    ctaHref: safeHref(cta?.href, base.ctaHref),
    deliveryHint: base.deliveryHint,
  };
}

function mapPromoBanners(section: CmsSection | undefined): HomepagePromoBanner[] {
  if (!section) return [];
  const items = contentArray<Record<string, unknown>>(section.content, "items");
  return items
    .map((item, index) => {
      const href = typeof item.href === "string" ? item.href : undefined;
      const layout = item.layout === "supporting" ? "supporting" : "dominant";
      return {
        id: String(item.id ?? `promo-${index}`),
        eyebrow: typeof item.eyebrow === "string" ? item.eyebrow : "",
        title: typeof item.title === "string" ? item.title : "",
        description: typeof item.description === "string" ? item.description : undefined,
        href: safeHref(href, "/deals"),
        ctaLabel: typeof item.ctaLabel === "string" ? item.ctaLabel : "Explore",
        imageUrl: safeImage(typeof item.imageUrl === "string" ? item.imageUrl : null),
        imageAlt: typeof item.imageAlt === "string" ? item.imageAlt : "Promotion",
        layout,
      } satisfies HomepagePromoBanner;
    })
    .filter((b) => b.title.length > 0);
}

function mapTrust(section: CmsSection | undefined): HomepageTrustPoint[] {
  if (!section) return [];
  const items = contentArray<Record<string, unknown>>(section.content, "items");
  const icons: HomepageTrustPoint["icon"][] = ["bolt", "shield", "verified", "return"];
  return items
    .map((item, index) => {
      const title = typeof item.title === "string" ? item.title : "";
      if (!title) return null;
      return {
        id: `trust-${index}`,
        title,
        description: typeof item.description === "string" ? item.description : title,
        icon: icons[index % icons.length],
      } satisfies HomepageTrustPoint;
    })
    .filter((row): row is HomepageTrustPoint => row !== null);
}

function mapTestimonials(section: CmsSection | undefined): HomepageTestimonial[] {
  if (!section) return [];
  const items = contentArray<Record<string, unknown>>(section.content, "items");
  return items
    .map((item, index) => {
      const quote = typeof item.quote === "string" ? item.quote : "";
      if (!quote) return null;
      return {
        id: `t-${index}`,
        quote,
        name: typeof item.name === "string" ? item.name : "Customer",
        location:
          typeof item.role === "string"
            ? item.role
            : typeof item.location === "string"
              ? item.location
              : "",
      } satisfies HomepageTestimonial;
    })
    .filter((row): row is HomepageTestimonial => row !== null);
}

function mapFinalCta(
  section: CmsSection | undefined,
  base: HomepagePayload["finalCta"],
): HomepagePayload["finalCta"] {
  if (!section) return base;
  const c = section.content ?? {};
  const cta = asCta(c.cta);
  return {
    title: contentString(c, "headline") || base.title,
    description: contentString(c, "body") || base.description,
    primaryCta: {
      label: cta?.label || base.primaryCta.label,
      href: safeHref(cta?.href, base.primaryCta.href),
    },
    secondaryCta: base.secondaryCta,
  };
}

function mapNewsletter(
  section: CmsSection | undefined,
  base: HomepagePayload["newsletter"],
): HomepagePayload["newsletter"] {
  if (!section) return base;
  const c = section.content ?? {};
  return {
    eyebrow: base.eyebrow,
    title: contentString(c, "headline") || base.title,
    description: contentString(c, "body") || base.description,
    privacyNote: base.privacyNote,
  };
}

function mapAiPrompts(
  section: CmsSection | undefined,
  base: HomepagePayload["aiPrompts"],
): HomepagePayload["aiPrompts"] {
  if (!section) return base;
  const c = section.content ?? {};
  const cta = asCta(c.cta);
  const label = cta?.label || contentString(c, "headline");
  if (!label) return base;
  return [
    {
      id: "cms-ai",
      label,
      href: safeHref(cta?.href, "/ai"),
    },
  ];
}

export type CmsHomepageCatalog = {
  featuredProducts: ProductCardModel[];
  newArrivalProducts: ProductCardModel[];
  saleCampaignCards: HomepagePayload["campaigns"];
  vaultProducts?: ProductCardModel[];
  vaultDeals?: HomepagePayload["vaultDeals"];
  brands: HomepagePayload["brands"];
  categories: HomepagePayload["categories"];
  journalArticles: HomepagePayload["journalArticles"];
  aiProducts?: ProductCardModel[];
};

/**
 * Map published, public-filtered CMS homepage sections onto the premium HomePageView payload.
 * Product rails use catalog data passed in — never invent stock/pricing.
 */
export function mapCmsHomepageToPayload(
  sections: CmsSection[] | null | undefined,
  catalog: CmsHomepageCatalog,
  generatedAt = new Date().toISOString(),
): HomepagePayload {
  const publicSections = filterPublicSections(sections, "desktop");
  const announcement = sectionByType(publicSections, "announcement_bar");
  const heroCandidates = publicSections.filter(
    (s) => s.type === "hero_slider" || s.type === "editorial_hero",
  );
  const hero =
    heroCandidates.find((section) => {
      const slides = contentArray<Record<string, unknown>>(section.content, "slides");
      return slides.some((slide) => {
        const media =
          slide.media && typeof slide.media === "object"
            ? (slide.media as { url?: string })
            : null;
        return (
          (typeof slide.imageUrl === "string" && slide.imageUrl.trim() !== "") ||
          (typeof media?.url === "string" && media.url.trim() !== "")
        );
      });
    }) ??
    heroCandidates[0];
  const promo = sectionByType(publicSections, "promo_banner");
  const trust = sectionByType(publicSections, "trust_strip");
  const testimonials = sectionByType(publicSections, "testimonials");
  const newsletter = sectionByType(publicSections, "newsletter");
  const finalCta = sectionByType(publicSections, "custom_cta");
  const aiCta = sectionByType(publicSections, "ai_assistant_cta");
  const featuredRail = sectionByType(publicSections, "product_rail");
  const newArrivalsRail = publicSections.find(
    (s) => s.type === "product_rail" && (s.data_source?.type === "new_arrivals" || s.key.includes("new")),
  );
  const flash = sectionByType(publicSections, "flash_deals");

  const safeBaseHero: HomepageHeroContent = {
    eyebrow: "ShopMind AI",
    title: "Less browsing.",
    titleEmphasis: "Better decisions.",
    description: "Discover curated products with or without AI.",
    primaryCta: { label: "Shop", href: "/shop" },
    secondaryCta: { label: "Categories", href: "/categories" },
    imageUrl: "/placeholders/product.svg",
    imageAlt: "ShopMind AI storefront",
  };

  const safeTeaser: HomepagePromoTeaser = {
    badge: "Welcome",
    message: "Browse published catalog products. Delivery confirms at checkout.",
    ctaLabel: "Shop",
    ctaHref: "/shop",
  };

  const featuredSection =
    publicSections.find((s) => s.type === "product_rail" && s.data_source?.type === "featured") ??
    featuredRail;

  const newArrivalsContent = newArrivalsRail?.content ?? {};
  const featuredProducts =
    featuredSection && featuredSection.data_source?.type !== "best_sellers"
      ? catalog.featuredProducts
      : catalog.featuredProducts;

  return {
    source: "api",
    generatedAt,
    promoTeaser: mapPromoTeaser(announcement, safeTeaser),
    hero: mapHero(hero, safeBaseHero),
    categories: catalog.categories,
    featuredProducts,
    trendingProducts: [],
    newArrivals: {
      eyebrow: "New arrivals",
      title: contentString(newArrivalsContent, "headline") || "Just landed",
      description: "Newest published products.",
      ctaLabel: asCta(newArrivalsContent.cta)?.label || "Shop new arrivals",
      ctaHref: safeHref(asCta(newArrivalsContent.cta)?.href, "/shop?sort=newest"),
      imageUrl: catalog.newArrivalProducts[0]?.imageUrl || "/placeholders/product.svg",
      imageAlt: catalog.newArrivalProducts[0]?.imageAlt || "New arrival",
      products: catalog.newArrivalProducts,
    },
    campaigns: [],
    vaultDeals: (() => {
      const base = catalog.vaultDeals;
      if (!base || base.products.length === 0) {
        if (!flash) return catalog.vaultDeals ?? null;
      }
      if (!base) return null;
      const c = flash?.content ?? {};
      const cta = asCta(c.cta);
      const limit =
        typeof c.limit === "number" && c.limit > 0 ? Math.min(24, c.limit) : base.products.length;
      return {
        ...base,
        eyebrow: contentString(c, "eyebrow") || base.eyebrow,
        title: contentString(c, "headline") || contentString(c, "title") || base.title,
        ctaLabel: cta?.label || base.ctaLabel,
        ctaHref: safeHref(cta?.href, base.ctaHref),
        products: base.products.slice(0, limit),
        autoplay: c.autoplay === true || c.autoplay === 1 || c.autoplay === "true",
        showArrows: c.show_arrows === false || c.showArrows === false ? false : base.showArrows,
      };
    })(),
    promoBanners: mapPromoBanners(promo),
    brands: catalog.brands,
    aiPrompts: mapAiPrompts(aiCta, [{ id: "ask-ai", label: "Ask ShopMind AI", href: "/ai" }]),
    aiProducts: catalog.aiProducts ?? [],
    trustPoints: mapTrust(trust),
    testimonials: mapTestimonials(testimonials),
    journalArticles: catalog.journalArticles,
    newsletter: mapNewsletter(newsletter, {
      eyebrow: "Newsletter",
      title: "Stay in the loop",
      description: "Editorial drops and AI tips — no spam.",
      privacyNote: "Unsubscribe anytime. We never invent offers in email.",
    }),
    finalCta: mapFinalCta(finalCta, {
      title: "Ready when you are",
      description: "Browse the catalog or ask the assistant — both paths work.",
      primaryCta: { label: "Start shopping", href: "/shop" },
      secondaryCta: { label: "Ask AI", href: "/ai" },
    }),
  };
}

/** True when public API returned a published homepage with sections. */
export function hasPublishedCmsHomepage(
  payload: { page?: unknown; sections?: CmsSection[] | null } | null | undefined,
): boolean {
  if (!payload?.page || typeof payload.page !== "object") return false;
  const page = payload.page as { status?: string };
  if (page.status && page.status !== "published") return false;
  return Array.isArray(payload.sections) && payload.sections.length > 0;
}
