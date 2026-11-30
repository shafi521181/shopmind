import { homepageFixture } from "@/data/fixtures/homepage";
import { fixtureBrands, fixtureProducts } from "@/data/fixtures/catalog";
import { shouldUseFixtures } from "@/lib/integration-mode";
import { apiAssetUrl } from "@/lib/mappers/catalog";
import { productToCardModel } from "@/lib/product-mapper";
import { discountPercent } from "@/features/catalog/lib/design-card-mappers";
import { liveCmsArticles, liveHomepage } from "@/services/live/cms-api";
import { liveListCategories } from "@/services/live/catalog-api";
import { resolveActiveCampaigns } from "@/cms/commerce-data";
import { listBrands, listCategories, searchProducts } from "@/services/catalog";
import {
  hasPublishedCmsHomepage,
  mapCmsHomepageToPayload,
} from "@/services/homepage-cms-map";
import { filterPublicSections } from "@/cms/section-utils";
import type { Brand, ListingQuery, Product } from "@/types/catalog";
import type { CmsArticle, CmsSection } from "@/types/cms";
import type { HomepageCategory, HomepagePayload, HomepageVaultDeals } from "@/types/homepage";
import type { Category } from "@/types/catalog";
import type { ProductCardModel } from "@/types/commerce";

export const HOMEPAGE_CATEGORY_LIMIT = 5;

/** Prefer catalog-backed cards when homepage slugs match so ATC/wishlist IDs align. */
function alignCard(card: ProductCardModel): ProductCardModel {
  const catalog = fixtureProducts.find((p) => p.slug === card.slug || p.id === card.id);
  if (!catalog) return card;
  const mapped = productToCardModel(catalog);
  const brand = fixtureBrands.find((b) => b.id === catalog.brandId);
  if (brand) mapped.brand = brand.name;
  if (card.badges?.length) mapped.badges = card.badges;
  if (card.imageUrl) {
    mapped.imageUrl = card.imageUrl;
    mapped.imageAlt = card.imageAlt || mapped.imageAlt;
  }
  return mapped;
}

function alignList(cards: ProductCardModel[]): ProductCardModel[] {
  return cards.map(alignCard);
}

export type HomepageServiceOptions = {
  /**
   * When true (default in local/dev without API), return isolated fixtures.
   * Production / CMS-SF live path: allowFixtures=false.
   */
  allowFixtures?: boolean;
};

function fixturesAllowed(explicit?: boolean): boolean {
  return shouldUseFixtures(process.env.NEXT_PUBLIC_USE_HOMEPAGE_FIXTURES, explicit);
}

function resolveCategoryImage(path?: string): string {
  return apiAssetUrl(path) || "/placeholders/product.svg";
}

/** Map catalog categories (backend homepage flags) → homepage tiles. Max 5. */
export function mapHomepageCategories(categories: Category[]): HomepageCategory[] {
  return categories.slice(0, HOMEPAGE_CATEGORY_LIMIT).map((category, index) => ({
    id: category.id,
    slug: category.slug,
    title: category.title,
    subtitle: category.description,
    href: `/categories/${category.slug}`,
    imageUrl: resolveCategoryImage(category.imageUrl),
    imageAlt: category.imageAlt || category.title,
    featured: index === 0,
    pieceLabel: index === 0 ? "Featured collection" : undefined,
  }));
}

async function resolveHomepageCategories(
  preferFixtures: boolean,
): Promise<HomepageCategory[]> {
  try {
    const live = await liveListCategories({ homepage: true });
    if (live.length > 0) {
      return mapHomepageCategories(live);
    }
  } catch {
    // API down / unset — fall through to fixtures when allowed
  }

  return preferFixtures
    ? homepageFixture.categories.slice(0, HOMEPAGE_CATEGORY_LIMIT)
    : [];
}

function fixtureHomepage(categories: HomepageCategory[]): HomepagePayload {
  return {
    ...homepageFixture,
    categories,
    vaultDeals: homepageFixture.vaultDeals,
    featuredProducts: alignList(homepageFixture.featuredProducts),
    trendingProducts: alignList(homepageFixture.trendingProducts),
    aiProducts: alignList(homepageFixture.aiProducts),
    newArrivals: {
      ...homepageFixture.newArrivals,
      products: alignList(homepageFixture.newArrivals.products),
    },
    generatedAt: new Date().toISOString(),
  };
}

/** Neutral shell — no Design fixture marketing copy when fixtures are disallowed. */
function emptyApiHomepage(categories: HomepageCategory[]): HomepagePayload {
  return {
    source: "api",
    generatedAt: new Date().toISOString(),
    promoTeaser: {
      badge: "Catalog",
      message: "Browse published products. Sale prices appear only when the catalog has a compare-at price.",
      ctaLabel: "Shop",
      ctaHref: "/shop",
    },
    hero: {
      eyebrow: "ShopMind AI",
      title: "Less browsing.",
      titleEmphasis: "Better decisions.",
      description: "Discover curated products with or without AI.",
      primaryCta: { label: "Shop", href: "/shop" },
      secondaryCta: { label: "Categories", href: "/categories" },
      imageUrl: "/placeholders/product.svg",
      imageAlt: "ShopMind AI storefront",
    },
    categories,
    featuredProducts: [],
    trendingProducts: [],
    campaigns: [],
    vaultDeals: null,
    promoBanners: [],
    brands: [],
    aiPrompts: [{ id: "ask-ai", label: "Ask ShopMind AI", href: "/ai" }],
    aiProducts: [],
    testimonials: [],
    trustPoints: [],
    journalArticles: [],
    newsletter: {
      eyebrow: "Newsletter",
      title: "Stay in the loop",
      description: "Editorial drops and AI tips — no spam.",
      privacyNote: "Unsubscribe anytime.",
    },
    newArrivals: {
      eyebrow: "New arrivals",
      title: "Just landed",
      description: "Newest published products.",
      ctaLabel: "Shop new arrivals",
      ctaHref: "/shop?sort=newest",
      imageUrl: "/placeholders/product.svg",
      imageAlt: "New arrival",
      products: [],
    },
    finalCta: {
      title: "Ready when you are",
      description: "Browse the catalog or ask the assistant — both paths work.",
      primaryCta: { label: "Start shopping", href: "/shop" },
      secondaryCta: { label: "Ask AI", href: "/ai" },
    },
  };
}

function cardsFor(products: Product[], brands: Brand[]): ProductCardModel[] {
  const names = new Map(brands.map((brand) => [brand.id, brand.name]));
  return products.map((product) => {
    const card = productToCardModel(product);
    const brand = names.get(product.brandId) || product.brandName;
    if (brand) card.brand = brand;
    return card;
  });
}

/** Sale badges only from authoritative compare-at vs selling price. */
function saleCardsFor(products: Product[], brands: Brand[]): ProductCardModel[] {
  const onSale = products.filter((product) => discountPercent(product) != null);
  return cardsFor(onSale, brands).map((card) => {
    const product = onSale.find((p) => p.id === card.id);
    const pct = product ? discountPercent(product) : null;
    return {
      ...card,
      badges: pct != null ? [`${pct}% OFF`] : card.badges,
    };
  });
}

function buildVaultDeals(
  products: ProductCardModel[],
  flash: { ends_at?: string | null; meta?: { cta_label?: string | null; cta_href?: string | null; headline?: string | null }; name?: string } | null,
  options?: { eyebrow?: string; title?: string; limit?: number; autoplay?: boolean; showArrows?: boolean },
): HomepageVaultDeals | null {
  const limit = Math.max(1, Math.min(24, options?.limit ?? 12));
  const sliced = products.slice(0, limit);
  if (sliced.length === 0) return null;

  const endsAt = flash?.ends_at && !Number.isNaN(new Date(flash.ends_at).getTime()) ? flash.ends_at : null;
  const timedFlash = Boolean(endsAt && new Date(endsAt).getTime() > Date.now());

  return {
    eyebrow: timedFlash
      ? options?.eyebrow || "Private Flash Release"
      : options?.eyebrow || "Vault finds",
    title: options?.title || flash?.meta?.headline || "Limited-Time Vault Finds",
    ctaLabel: flash?.meta?.cta_label || "View All Vault Drops",
    ctaHref: flash?.meta?.cta_href || "/deals",
    endsAt: timedFlash ? endsAt : null,
    timedFlash,
    products: sliced,
    autoplay: options?.autoplay === true,
    showArrows: options?.showArrows !== false,
  };
}

function articleCards(payload: { data?: CmsArticle[] } | CmsArticle[]): HomepagePayload["journalArticles"] {
  const rows = Array.isArray(payload) ? payload : payload.data ?? [];
  return rows
    .filter((article) => !article.status || article.status === "published")
    .slice(0, 3)
    .map((article) => ({
      id: String(article.id),
      category: "Journal",
      title: article.title,
      excerpt: article.excerpt ?? "",
      href: `/journal/${article.slug}`,
      imageUrl: apiAssetUrl(article.hero_image_path) || "/placeholders/product.svg",
      imageAlt: article.title,
    }));
}

const liveQuery = (partial: Partial<ListingQuery> & Pick<ListingQuery, "sort">): ListingQuery => ({
  page: 1,
  pageSize: 8,
  ...partial,
});

async function loadCatalogSlices() {
  const [featured, newest, sale, brands, categories, articles, flashCampaigns] = await Promise.all([
    searchProducts(liveQuery({ sort: "featured", featured: true }), { allowFixtures: false }),
    searchProducts(liveQuery({ sort: "newest" }), { allowFixtures: false }),
    searchProducts(liveQuery({ sort: "newest", onSale: true, pageSize: 12 }), { allowFixtures: false }),
    listBrands({ strict: true }),
    listCategories({ strict: true, homepage: true }),
    liveCmsArticles("en"),
    resolveActiveCampaigns(true),
  ]);

  const featuredCards = cardsFor(featured.items, brands);
  const arrivalCards = cardsFor(newest.items, brands);
  const vaultProducts = saleCardsFor(sale.items, brands);
  const flash =
    flashCampaigns.find((c) => c.ends_at && new Date(c.ends_at).getTime() > Date.now()) ??
    flashCampaigns[0] ??
    null;

  return {
    featuredCards,
    arrivalCards,
    vaultProducts,
    vaultDeals: buildVaultDeals(vaultProducts, flash),
    /** Legacy campaign-tile shape kept empty — product vault uses vaultDeals */
    saleCards: [] as HomepagePayload["campaigns"],
    brands: brands.slice(0, 8).map((brand) => ({
      id: brand.id,
      name: brand.name,
      tagline:
        typeof brand.productCount === "number"
          ? `${brand.productCount} published`
          : "Published brand",
      href: `/brands/${brand.slug}`,
    })),
    categories: mapHomepageCategories(categories),
    journalArticles: articleCards(articles.data),
  };
}

/**
 * Homepage data access layer.
 * Live mode prefers published CMS homepage sections (premium HomePageView mapping),
 * with catalog collections for product rails. Draft CMS never appears.
 * Explicit allowFixtures remains for isolated unit tests.
 */
export async function getHomepagePayload(
  options: HomepageServiceOptions = {},
): Promise<HomepagePayload> {
  const preferFixtures = fixturesAllowed(options.allowFixtures);
  if (preferFixtures) {
    const categories = await resolveHomepageCategories(true);
    return fixtureHomepage(categories);
  }

  const catalog = await loadCatalogSlices();

  try {
    const cmsRes = await liveHomepage("en");
    const cmsData = cmsRes.data as {
      page?: { status?: string };
      sections?: CmsSection[];
    };
    if (hasPublishedCmsHomepage(cmsData)) {
      const sections = filterPublicSections(cmsData.sections, "desktop");
      return mapCmsHomepageToPayload(sections, {
        featuredProducts: catalog.featuredCards,
        newArrivalProducts: catalog.arrivalCards,
        saleCampaignCards: catalog.saleCards,
        vaultProducts: catalog.vaultProducts,
        vaultDeals: catalog.vaultDeals,
        brands: catalog.brands,
        categories: catalog.categories,
        journalArticles: catalog.journalArticles,
        aiProducts: [],
      });
    }
  } catch {
    // CMS unreachable — catalog shell below
  }

  return {
    ...emptyApiHomepage(catalog.categories),
    featuredProducts: catalog.featuredCards,
    brands: catalog.brands,
    campaigns: [],
    vaultDeals: catalog.vaultDeals,
    journalArticles: catalog.journalArticles,
    newArrivals: {
      ...emptyApiHomepage(catalog.categories).newArrivals,
      imageUrl: catalog.arrivalCards[0]?.imageUrl || "/placeholders/product.svg",
      imageAlt: catalog.arrivalCards[0]?.imageAlt || "New arrival",
      products: catalog.arrivalCards,
    },
    generatedAt: new Date().toISOString(),
  };
}
