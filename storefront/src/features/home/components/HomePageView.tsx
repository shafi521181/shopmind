import type { HomepagePayload } from "@/types/homepage";
import { HomeHero } from "./HomeHero";
import { HomePromoTeaser } from "./HomePromoTeaser";
import { HomeCategories } from "./HomeCategories";
import { HomeDeals } from "./HomeDeals";
import { HomeFeaturedProducts } from "./HomeFeaturedProducts";
import { HomePromoBanners } from "./HomePromoBanners";
import { HomeTrending } from "./HomeTrending";
import { HomeNewArrivals } from "./HomeNewArrivals";
import { HomeAiDiscovery } from "./HomeAiDiscovery";
import { HomeBrands } from "./HomeBrands";
import { HomeTrust } from "./HomeTrust";
import { HomeTestimonials } from "./HomeTestimonials";
import { HomeJournal } from "./HomeJournal";
import { HomeFinalCta } from "./HomeFinalCta";

/**
 * Premium homepage composition. Empty CMS/catalog slices are omitted — no Design fixture bleed.
 * Section order matches Stitch / CmsHomepageSeeder (teaser → hero → … → final CTA).
 */
export function HomePageView({ data }: { data: HomepagePayload }) {
  const showTrending =
    data.trendingProducts.length > 0 || data.featuredProducts.length > 0;
  const showAi =
    data.aiPrompts.length > 0 || data.aiProducts.length > 0;
  const showJournal =
    data.journalArticles.length > 0 || Boolean(data.newsletter?.title);

  return (
    <div className="flex w-full flex-col" data-homepage-source={data.source}>
      {data.promoTeaser ? <HomePromoTeaser teaser={data.promoTeaser} /> : null}
      <HomeHero hero={data.hero} />
      {data.categories.length > 0 ? <HomeCategories categories={data.categories} /> : null}
      {data.vaultDeals && data.vaultDeals.products.length > 0 ? (
        <HomeDeals vault={data.vaultDeals} />
      ) : null}
      {data.featuredProducts.length > 0 ? (
        <HomeFeaturedProducts products={data.featuredProducts} />
      ) : null}
      {data.promoBanners.length > 0 ? <HomePromoBanners banners={data.promoBanners} /> : null}
      {showTrending ? (
        <HomeTrending trending={data.trendingProducts} bestSellers={data.featuredProducts} />
      ) : null}
      {data.newArrivals.products.length > 0 ? <HomeNewArrivals data={data.newArrivals} /> : null}
      {showAi ? <HomeAiDiscovery prompts={data.aiPrompts} products={data.aiProducts} /> : null}
      {data.brands.length > 0 ? <HomeBrands brands={data.brands} /> : null}
      {data.trustPoints.length > 0 ? <HomeTrust points={data.trustPoints} /> : null}
      {data.testimonials.length > 0 ? (
        <HomeTestimonials testimonials={data.testimonials} />
      ) : null}
      {showJournal ? (
        <HomeJournal articles={data.journalArticles} newsletter={data.newsletter} />
      ) : null}
      {data.finalCta ? <HomeFinalCta finalCta={data.finalCta} /> : null}
    </div>
  );
}
