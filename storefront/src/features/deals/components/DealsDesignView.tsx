"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { dealsDesignChrome as data } from "@/data/fixtures/deals-design-chrome";
import type { Brand, Category, ListingQuery, ListingSort, PaginatedProductResponse } from "@/types/catalog";
import {
  HybridPagination,
  PaginationSkeletonGrid,
  paginationCopy,
} from "@/components/pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatMoney } from "@/lib/format-money";
import { getNextPageCount } from "@/lib/pagination-utils";
import { availabilityLabel } from "@/lib/product-mapper";
import { useProductListing } from "@/features/catalog/hooks/useProductListing";
import { catalogAssurancePoints } from "@/features/catalog/lib/catalog-assurance";
import { availabilityTone, discountPercent } from "@/features/catalog/lib/design-card-mappers";

const DEAL_DEFAULTS: Partial<ListingQuery> = { onSale: true };

const SORT_OPTIONS: { value: ListingSort; label: string }[] = [
  { value: "relevance", label: "Recommended" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "newest", label: "Latest Additions" },
];

const PRICE_RANGES = [
  { id: "any", label: "Price: Any Range" },
  { id: "under-5000", label: "Under ৳5,000", maxPrice: 5000 },
  { id: "5000-20000", label: "৳5,000 — ৳20,000", minPrice: 5000, maxPrice: 20000 },
  { id: "over-20000", label: "Over ৳20,000", minPrice: 20000 },
] as const;

const ASSURANCE_ICONS = ["price_check", "inventory_2", "local_shipping", "support_agent"] as const;

function priceRangeId(query: ListingQuery): string {
  const match = PRICE_RANGES.find(
    (r) =>
      ("minPrice" in r ? r.minPrice : undefined) === query.minPrice &&
      ("maxPrice" in r ? r.maxPrice : undefined) === query.maxPrice,
  );
  return match?.id ?? "any";
}

function Ms({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden data-ms={name} />
  );
}

/** Deals = live products with an active compare-at discount (`on_sale`). No invented offers. */
export function DealsDesignView({
  initial,
  brands,
  categories,
}: {
  initial: PaginatedProductResponse;
  brands: Brand[];
  categories: Category[];
}) {
  // Deals commerce data is always live catalog — never fixture products/prices/discounts.
  const { query, patchQuery, pagination, listingRef, facets } = useProductListing(
    initial,
    DEAL_DEFAULTS,
    { allowFixtures: false },
  );
  const brandNames = useMemo(() => new Map(brands.map((b) => [b.id, b.name])), [brands]);
  const categoryTitles = useMemo(() => new Map(categories.map((c) => [c.id, c.title])), [categories]);
  const categoryImages = useMemo(() => new Map(categories.map((c) => [c.slug, c.imageUrl])), [categories]);
  const dealCards = useMemo(
    () =>
      pagination.items.map((p) => {
        const percent = discountPercent(p);
        return {
          id: p.id,
          slug: p.slug,
          title: p.title,
          imageUrl: p.imageUrl,
          imageAlt: p.imageAlt,
          off: percent ? `-${percent}%` : undefined,
          category: categoryTitles.get(p.categoryId) ?? "",
          blurb: brandNames.get(p.brandId) ?? "",
          price: formatMoney({ amount: p.price.amount, currency: p.price.currency }),
          compare:
            p.compareAtPrice && p.compareAtPrice.amount > p.price.amount
              ? formatMoney({ amount: p.compareAtPrice.amount, currency: p.compareAtPrice.currency })
              : undefined,
          availability: p.availability,
          availabilityLabel: availabilityLabel(p),
        };
      }),
    [pagination.items, brandNames, categoryTitles],
  );
  const rangeStart = pagination.total === 0 ? 0 : (pagination.startPage - 1) * pagination.pageSize + 1;
  const rangeEnd = pagination.total === 0 ? 0 : rangeStart + pagination.items.length - 1;
  const topCategories = useMemo(() => categories.filter((c) => !c.parentId), [categories]);

  const dealCategories = useMemo(
    () =>
      (facets.find((f) => f.key === "category")?.options ?? [])
        .filter((o) => (o.count ?? 0) > 0)
        .sort((a, b) => (b.count ?? 0) - (a.count ?? 0)),
    [facets],
  );
  const dealBrandCount = (facets.find((f) => f.key === "brand")?.options ?? []).filter(
    (o) => (o.count ?? 0) > 0,
  ).length;
  const spotlight = useMemo(() => {
    const best = [...initial.items]
      .map((p) => ({ product: p, percent: discountPercent(p) ?? 0 }))
      .sort((a, b) => b.percent - a.percent)[0];
    return best && best.percent > 0 ? best : null;
  }, [initial.items]);
  const heroMetrics = [
    { value: String(initial.total), label: initial.total === 1 ? "Active Offer" : "Active Offers", tone: "secondary" },
    { value: String(dealCategories.length), label: "Categories", tone: "on" },
    { value: String(dealBrandCount), label: "Brands", tone: "primary" },
  ] as const;

  const [searchDraft, setSearchDraft] = useState(query.q ?? "");
  const runDealSearch = (q: string) => {
    patchQuery({ q: q.trim() || undefined });
    listingRef.current?.scrollIntoView({ block: "start" });
  };

  return (
    <main className="min-h-[calc(100vh-20rem)] w-full bg-surface">
      <div className="flex w-full flex-col">
        {/* Top Breadcrumb & Status Bar */}
        <div className="w-full bg-surface-container-low py-space-sm">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-space-sm px-margin-sm lg:px-margin">
            <nav className="flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant">
              <Link href="/" className="transition-colors hover:text-on-surface">
                Home
              </Link>
              <span className="text-outline">/</span>
              <span className="font-semibold text-on-surface">Deals &amp; Offers</span>
            </nav>
            <div className="flex items-center gap-space-md">
              <span className="inline-flex items-center gap-1.5 font-label-sm text-label-sm font-semibold text-primary">
                <span className="h-2 w-2 animate-ping rounded-full bg-primary" />
                Live catalog prices
              </span>
              <span className="hidden text-[12px] text-outline md:inline">|</span>
              <span className="hidden font-label-sm text-label-sm text-on-surface-variant md:inline">
                Prices in BDT (৳)
              </span>
            </div>
          </div>
        </div>

        {/* Hero */}
        <section className="relative w-full overflow-hidden bg-surface py-space-xl">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="grid grid-cols-1 items-center gap-gutter lg:grid-cols-12">
              <div className="flex flex-col items-start gap-space-md lg:col-span-6">
                <div className="inline-flex items-center gap-space-xs rounded-full bg-primary-fixed/60 px-space-md py-1 text-on-primary-fixed">
                  <Ms name="auto_awesome" className="text-[15px]" />
                  <span className="font-label-sm text-label-sm font-bold tracking-widest uppercase">
                    {data.hero.badge}
                  </span>
                </div>
                <h1 className="font-headline-2xl text-headline-2xl leading-none tracking-tight text-on-surface">
                  {data.hero.titleLead}
                  <br />
                  <span className="font-normal text-primary italic">{data.hero.titleAccent}</span>
                </h1>
                <p className="max-w-xl font-body-xl text-body-xl text-on-surface-variant">
                  Every product here is currently priced below its regular price in the store
                  catalog — no countdowns, no invented savings.
                </p>
                <div className="flex flex-wrap items-center gap-space-md pt-space-xs">
                  <a
                    href="#catalog"
                    className="rounded-full bg-inverse-surface px-space-xl py-3.5 font-label-lg text-label-lg text-on-primary shadow-md transition-all duration-200 hover:scale-[1.02] hover:bg-tertiary"
                  >
                    {data.hero.ctaPrimary}
                  </a>
                  <a
                    href="#deal-categories"
                    className="rounded-full bg-surface-container px-space-lg py-3.5 font-label-lg text-label-lg text-on-surface shadow-sm transition-all duration-200 hover:bg-surface-container-high"
                  >
                    Browse by Category
                  </a>
                </div>
                <div className="grid w-full max-w-lg grid-cols-3 gap-space-md rounded-xl bg-surface-container-lowest p-space-md pt-space-md shadow-sm">
                  {heroMetrics.map((metric) => (
                    <div key={metric.label}>
                      <p
                        className={`font-price-display text-price-display ${
                          metric.tone === "secondary"
                            ? "text-secondary"
                            : metric.tone === "primary"
                              ? "text-primary"
                              : "text-on-surface"
                        }`}
                      >
                        {metric.value}
                      </p>
                      <p className="font-label-sm text-label-sm text-on-surface-variant">
                        {metric.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative mt-space-lg lg:col-span-6 lg:mt-0">
                <div className="relative h-[520px] w-full overflow-hidden rounded-2xl bg-surface-container-low p-4">
                  <div className="absolute inset-0 m-4 overflow-hidden rounded-xl shadow-lg">
                    <Image
                      src={data.hero.heroUrl}
                      alt={data.hero.collageAlt}
                      fill
                      className="object-cover"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      priority
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-inverse-surface/60 via-transparent to-transparent" />
                    <div className="absolute bottom-6 left-6 text-on-primary">
                      <span className="rounded-full bg-surface-bright/20 px-3 py-1 font-label-sm text-label-sm tracking-widest uppercase backdrop-blur-md">
                        Curator&apos;s Spotlight
                      </span>
                      <p className="mt-1 font-headline-sm text-headline-sm text-surface-bright">
                        {data.hero.collageCaption}
                      </p>
                    </div>
                  </div>
                  {spotlight ? (
                    <Link
                      href={`/products/${spotlight.product.slug}`}
                      className="absolute -bottom-2 -left-3 z-20 flex w-64 items-center gap-space-sm rounded-xl bg-surface-container-lowest p-space-md shadow-xl transition-transform duration-300 hover:scale-105 md:left-2"
                    >
                      <div className="relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-surface-container">
                        <Image
                          src={spotlight.product.imageUrl}
                          alt={spotlight.product.imageAlt}
                          width={56}
                          height={56}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="font-label-sm text-label-sm font-bold text-secondary uppercase">
                          {spotlight.percent}% off
                        </span>
                        <p className="truncate font-body-md text-body-md font-semibold text-on-surface">
                          {spotlight.product.title}
                        </p>
                        <p className="font-price-display text-[15px] text-on-surface">
                          {formatMoney(spotlight.product.price)}
                        </p>
                      </div>
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Categories with active offers */}
        {dealCategories.length > 0 ? (
          <section id="deal-categories" className="w-full scroll-mt-28 bg-surface-container-low py-space-xl">
            <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
              <div className="mb-space-lg flex flex-col justify-between md:flex-row md:items-end">
                <div>
                  <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary uppercase">
                    {data.categories.eyebrow}
                  </span>
                  <h2 className="font-headline-lg text-headline-lg text-on-surface">
                    {data.categories.title}
                  </h2>
                </div>
                <p className="mt-2 font-body-md text-body-md text-on-surface-variant md:mt-0">
                  Counts are live offers in each category.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-space-md md:grid-cols-3 lg:grid-cols-5">
                {dealCategories.map((option) => {
                  const imageUrl = categoryImages.get(option.value);
                  const active = query.category === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        patchQuery({ category: active ? undefined : option.value });
                        listingRef.current?.scrollIntoView({ block: "start" });
                      }}
                      className={`group flex h-64 flex-col justify-between rounded-xl bg-surface-container-lowest p-space-md text-left shadow-sm transition-all duration-300 hover:shadow-md ${
                        active ? "ring-2 ring-primary" : ""
                      }`}
                    >
                      <div className="relative h-36 w-full overflow-hidden rounded-lg bg-surface-container">
                        {imageUrl ? (
                          <Image
                            src={imageUrl}
                            alt=""
                            fill
                            sizes="280px"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : null}
                      </div>
                      <div className="mt-space-sm">
                        <span className="mb-1 inline-block rounded-full bg-secondary-fixed px-2 py-0.5 font-label-sm text-label-sm font-bold text-on-secondary-fixed">
                          {option.count} {option.count === 1 ? "Offer" : "Offers"} Active
                        </span>
                        <h3 className="font-headline-sm text-[18px] text-on-surface transition-colors group-hover:text-primary">
                          {option.label}
                        </h3>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        ) : null}

        {/* Deal search */}
        <section className="w-full bg-surface py-space-xl">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="rounded-2xl bg-gradient-to-br from-surface-container-low via-primary-fixed/20 to-surface-container-lowest p-space-lg shadow-md md:p-space-xl">
              <div className="max-w-2xl">
                <div className="mb-space-sm inline-flex items-center gap-2 rounded-full bg-primary px-3 py-1 font-label-sm text-label-sm font-bold tracking-wider text-on-primary uppercase">
                  <Ms name="psychology" className="text-[14px]" /> Deal Finder
                </div>
                <h2 className="mb-2 font-headline-lg text-headline-lg text-on-surface">
                  {data.ai.title}
                </h2>
                <p className="mb-space-md font-body-md text-body-md text-on-surface-variant">
                  Search the current offers by product, brand, or material.
                </p>
                <form
                  role="search"
                  className="mb-space-sm flex items-center rounded-full bg-surface-container-lowest p-2 pl-5 shadow-md"
                  onSubmit={(e) => {
                    e.preventDefault();
                    runDealSearch(searchDraft);
                  }}
                >
                  <Ms name="search_spark" className="mr-2 text-[22px] text-primary" />
                  <input
                    value={searchDraft}
                    onChange={(e) => setSearchDraft(e.target.value)}
                    aria-label="Search current offers"
                    className="w-full border-0 bg-transparent font-body-md text-body-md text-on-surface outline-none placeholder:text-outline"
                    placeholder="e.g. silk, headphones, ceramic…"
                    type="search"
                  />
                  <button
                    type="submit"
                    className="flex flex-shrink-0 items-center gap-1 rounded-full bg-primary px-5 py-2.5 font-label-md text-label-md text-on-primary transition-colors hover:bg-primary-container"
                  >
                    Search Offers
                  </button>
                </form>
                {query.q ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchDraft("");
                      runDealSearch("");
                    }}
                    className="rounded-full bg-surface-container-lowest px-3 py-1.5 font-label-sm text-label-sm text-on-surface shadow-sm transition-colors hover:bg-primary-fixed/50"
                  >
                    Clear search “{query.q}”
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        {/* Catalog */}
        <section className="w-full bg-surface-container-low py-space-xl" id="catalog">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="mb-space-lg flex flex-col justify-between md:flex-row md:items-end">
              <div>
                <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary uppercase">
                  {data.catalog.eyebrow}
                </span>
                <h2 className="font-headline-lg text-headline-lg text-on-surface">
                  {data.catalog.title}
                </h2>
              </div>
              <div className="mt-2 font-body-md text-body-md text-on-surface-variant md:mt-0" aria-live="polite">
                Showing{" "}
                <span className="font-bold text-on-surface">
                  {rangeStart}–{rangeEnd} of {pagination.total}
                </span>{" "}
                active deals
              </div>
            </div>

            <div className="mb-space-lg flex flex-wrap items-center justify-between gap-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
              <div className="flex flex-wrap items-center gap-space-sm">
                <div className="relative">
                  <label className="sr-only" htmlFor="deals-filter-category">
                    Filter by category
                  </label>
                  <select
                    id="deals-filter-category"
                    value={query.category ?? ""}
                    onChange={(e) => patchQuery({ category: e.target.value || undefined })}
                    className="cursor-pointer appearance-none rounded-full bg-surface-container-low py-2.5 pr-9 pl-4 font-label-md text-label-md text-on-surface outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <option value="">All Categories</option>
                    {topCategories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                  <Ms
                    name="expand_more"
                    className="pointer-events-none absolute top-3 right-3 text-[16px] text-outline"
                  />
                </div>
                <div className="relative">
                  <label className="sr-only" htmlFor="deals-filter-price">
                    Filter by price
                  </label>
                  <select
                    id="deals-filter-price"
                    value={priceRangeId(query)}
                    onChange={(e) => {
                      const range = PRICE_RANGES.find((r) => r.id === e.target.value);
                      patchQuery({
                        minPrice: range && "minPrice" in range ? range.minPrice : undefined,
                        maxPrice: range && "maxPrice" in range ? range.maxPrice : undefined,
                      });
                    }}
                    className="cursor-pointer appearance-none rounded-full bg-surface-container-low py-2.5 pr-9 pl-4 font-label-md text-label-md text-on-surface outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {PRICE_RANGES.map((range) => (
                      <option key={range.id} value={range.id}>
                        {range.label}
                      </option>
                    ))}
                  </select>
                  <Ms
                    name="expand_more"
                    className="pointer-events-none absolute top-3 right-3 text-[16px] text-outline"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="deals-sort" className="font-label-sm text-label-sm text-outline">
                  Sort By:
                </label>
                <div className="relative">
                  <select
                    id="deals-sort"
                    aria-label="Sort deals"
                    value={SORT_OPTIONS.some((o) => o.value === query.sort) ? query.sort : "relevance"}
                    onChange={(e) => patchQuery({ sort: e.target.value as ListingSort })}
                    className="cursor-pointer appearance-none rounded-full bg-surface-container-low py-2 pr-8 pl-4 font-label-md text-label-md font-semibold text-on-surface outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <Ms
                    name="expand_more"
                    className="pointer-events-none absolute top-2.5 right-2.5 text-[16px] text-outline"
                  />
                </div>
              </div>
            </div>

            <div
              ref={listingRef}
              data-testid="product-listing"
              className="scroll-mt-28"
              aria-busy={pagination.isLoading || pagination.isLoadingMore}
            >
              {pagination.isLoading ? (
                <PaginationSkeletonGrid
                  count={pagination.pageSize}
                  className="grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4"
                />
              ) : pagination.total === 0 ? (
                <EmptyState
                  title="No active deals match"
                  description="Only products currently priced below their regular price appear here."
                />
              ) : null}
              <div hidden={pagination.isLoading} className="grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4">
                {dealCards.map((product) => (
                  <div
                    key={product.id}
                    className="group flex flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-md shadow-sm transition-all duration-300 hover:shadow-md"
                  >
                    <div className="relative mb-space-md">
                      {product.off ? (
                        <span className="absolute top-3 left-3 z-10 rounded-full bg-secondary-container px-2 py-0.5 font-label-sm text-label-sm font-bold text-on-secondary-container">
                          {product.off}
                        </span>
                      ) : null}
                      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface-container-low">
                        <Image
                          src={product.imageUrl}
                          alt={product.imageAlt}
                          fill
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                          sizes="(max-width: 640px) 100vw, 25vw"
                        />
                      </div>
                    </div>
                    <div>
                      <p className="mb-1 font-label-sm text-label-sm tracking-wider text-outline uppercase">
                        {product.category}
                      </p>
                      <h3 className="line-clamp-1 font-headline-sm text-[18px] text-on-surface transition-colors group-hover:text-primary">
                        <Link href={`/products/${product.slug}`}>{product.title}</Link>
                      </h3>
                      <p className="line-clamp-1 font-body-md text-body-md text-on-surface-variant">
                        {product.blurb}
                      </p>
                      <p className={`mb-space-sm font-label-sm text-label-sm ${availabilityTone(product.availability)}`}>
                        {product.availabilityLabel}
                      </p>
                      <div className="mb-space-md flex items-baseline gap-space-sm">
                        <span className="font-price-display text-price-display text-on-surface">
                          {product.price}
                        </span>
                        {product.compare ? (
                          <span className="font-body-md text-body-md text-outline line-through">
                            {product.compare}
                          </span>
                        ) : null}
                      </div>
                      <Link
                        href={`/products/${product.slug}`}
                        className="flex w-full items-center justify-center gap-1.5 rounded-full bg-surface-container py-2.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-inverse-surface hover:text-on-primary"
                      >
                        <Ms name="shopping_bag" className="text-[16px]" /> View Deal
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
              {pagination.isLoadingMore ? (
                <PaginationSkeletonGrid
                  count={getNextPageCount(pagination.highestLoadedPage, pagination.pageSize, pagination.total)}
                  className="mt-gutter grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4"
                />
              ) : null}
              <HybridPagination pagination={pagination} copy={paginationCopy.deals} />
            </div>
          </div>
        </section>

        {/* Assurance */}
        <section className="w-full bg-surface py-space-xl">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-4">
              {catalogAssurancePoints.map((item, index) => (
                <div key={item.title} className="flex items-start gap-space-sm">
                  <Ms name={ASSURANCE_ICONS[index] ?? "verified_user"} className="mt-0.5 text-[28px] text-primary" />
                  <div>
                    <h3 className="font-headline-sm text-[16px] text-on-surface">{item.title}</h3>
                    <p className="font-body-md text-body-md text-on-surface-variant">
                      {item.href ? (
                        <Link href={item.href} className="underline-offset-4 hover:text-primary hover:underline">
                          {item.description}
                        </Link>
                      ) : (
                        item.description
                      )}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
