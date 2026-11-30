"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Brand, ListingQuery, ListingSort, PaginatedProductResponse } from "@/types/catalog";
import {
  HybridPagination,
  PaginationSkeletonGrid,
  paginationCopy,
} from "@/components/pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatMoney } from "@/lib/format-money";
import { getNextPageCount } from "@/lib/pagination-utils";
import { availabilityLabel } from "@/lib/product-mapper";
import { useWishlist } from "@/providers/WishlistProvider";
import { useProductListing } from "@/features/catalog/hooks/useProductListing";
import { catalogAssurancePoints } from "@/features/catalog/lib/catalog-assurance";
import { availabilityTone } from "@/features/catalog/lib/design-card-mappers";
import { FilterDrawer } from "@/features/catalog/components/FilterDrawer";
import { ListingFilters } from "@/features/catalog/components/ListingFilters";

function Ms({
  name,
  className = "",
  filled = false,
}: {
  name: string;
  className?: string;
  filled?: boolean;
}) {
  return (
    <span
      className={`${filled ? "material-symbols-filled" : "material-symbols-outlined"} ${className}`}
     aria-hidden data-ms={name} />
  );
}

const SORT_OPTIONS: { value: ListingSort; label: string }[] = [
  { value: "relevance", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];
const TRUST_ICONS = ["price_check", "inventory_2", "local_shipping", "support_agent"] as const;

function initials(name: string): string {
  return name
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
}

/** Brand storefront: real brand record + live products locked to `brand=<slug>`. */
export function BrandDetailsDesignView({
  brand,
  initial,
}: {
  brand: Brand;
  initial: PaginatedProductResponse;
}) {
  const defaults = useMemo<Partial<ListingQuery>>(() => ({ brand: [brand.slug] }), [brand.slug]);
  const { query, patchQuery, pagination, listingRef, facets } = useProductListing(initial, defaults);
  const { isSaved, toggle } = useWishlist();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [filterOpen, setFilterOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");

  const filterFacets = useMemo(() => facets.filter((f) => f.key !== "brand"), [facets]);
  const availableNow = (facets.find((f) => f.key === "availability")?.options ?? [])
    .filter((o) => o.value === "in_stock" || o.value === "low_stock")
    .reduce((n, o) => n + (o.count ?? 0), 0);
  const categoryCount = (facets.find((f) => f.key === "category")?.options ?? []).filter(
    (o) => (o.count ?? 0) > 0,
  ).length;
  const hasActiveFilters =
    Boolean(query.q) ||
    Boolean(query.category) ||
    (query.availability?.length ?? 0) > 0 ||
    query.minPrice != null ||
    query.maxPrice != null ||
    Object.values(query.attributes ?? {}).some((v) => v.length > 0);
  const resetFilters = () =>
    patchQuery({
      q: undefined,
      category: undefined,
      availability: [],
      minPrice: undefined,
      maxPrice: undefined,
      attributes: undefined,
    });
  const [searchDraft, setSearchDraft] = useState(query.q ?? "");
  const [syncedQ, setSyncedQ] = useState(query.q);
  if (syncedQ !== query.q) {
    setSyncedQ(query.q);
    setSearchDraft(query.q ?? "");
  }

  const stats = [
    { label: "Products", value: String(brand.productCount ?? pagination.total), tone: "default" },
    { label: "Available Now", value: String(availableNow), tone: "primary" },
    { label: "Categories", value: String(categoryCount), tone: "default" },
  ] as const;
  const rangeStart = pagination.total === 0 ? 0 : (pagination.startPage - 1) * pagination.pageSize + 1;
  const rangeEnd = pagination.total === 0 ? 0 : rangeStart + pagination.items.length - 1;

  const brandMark = (size: "sm" | "lg") => {
    const box = size === "lg" ? "h-40 w-40 text-[56px]" : "h-14 w-24 text-headline-md";
    return brand.imageUrl ? (
      <div className={`relative ${box} overflow-hidden rounded-lg bg-surface-container-lowest shadow-sm`}>
        <Image
          src={brand.imageUrl}
          alt={brand.imageAlt ?? `${brand.name} logo`}
          fill
          className="object-contain p-2"
          sizes={size === "lg" ? "160px" : "96px"}
        />
      </div>
    ) : (
      <div
        aria-hidden
        className={`flex ${box} items-center justify-center rounded-lg bg-on-surface font-headline-md font-bold tracking-[0.2em] text-surface shadow-sm`}
      >
        {initials(brand.name)}
      </div>
    );
  };

  return (
    <main className="min-h-[calc(100vh-28rem)] w-full bg-surface">
      <div className="flex w-full flex-col">
        {/* 1. Breadcrumb & Brand Identity */}
        <section className="w-full bg-surface-container-low py-space-md">
          <div className="mx-auto max-w-[1440px] px-margin">
            <nav
              aria-label="Breadcrumb"
              className="mb-space-md flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant"
            >
              <Link href="/" className="transition-colors hover:text-primary-container">
                Home
              </Link>
              <span className="text-outline-variant">/</span>
              <Link href="/brands" className="transition-colors hover:text-primary-container">
                Brands
              </Link>
              <span className="text-outline-variant">/</span>
              <span className="font-semibold text-on-surface">{brand.name}</span>
            </nav>

            <div className="flex flex-col items-start justify-between gap-space-lg rounded-xl bg-surface-container-lowest p-space-lg shadow-sm lg:flex-row lg:items-center">
              <div className="flex flex-col items-start gap-space-lg sm:flex-row sm:items-center">
                {brandMark("sm")}
                <div className="flex flex-col gap-1">
                  <span className="font-headline-sm text-headline-sm text-on-surface">{brand.name}</span>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    {brand.productCount ?? pagination.total}{" "}
                    {(brand.productCount ?? pagination.total) === 1 ? "product" : "products"} in the catalog
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-space-md">
                <div className="flex items-center gap-space-sm rounded-full bg-surface-container-high px-space-md py-space-xs font-label-md text-label-md text-on-surface">
                  <span
                    className={`h-2 w-2 rounded-full ${availableNow > 0 ? "bg-primary-container" : "bg-outline"}`}
                  />
                  <span>{availableNow} available now</span>
                </div>
                {brand.websiteUrl ? (
                  <a
                    href={brand.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-space-xs font-label-md text-label-md text-primary-container hover:underline"
                  >
                    <Ms name="open_in_new" className="text-[16px]" />
                    <span>Official website</span>
                  </a>
                ) : null}
                <div className="flex items-center gap-space-sm pl-space-sm">
                  <a
                    href="#brand-catalog"
                    className="font-label-md text-label-md font-semibold text-on-surface transition-colors hover:text-primary-container"
                  >
                    Explore Catalog ↓
                  </a>
                  <span className="text-outline-variant">•</span>
                  <a
                    href="#ai-advisor"
                    className="flex items-center gap-1 font-label-md text-label-md font-semibold text-primary-container transition-colors hover:text-primary"
                  >
                    <Ms name="auto_awesome" className="text-[14px]" /> AI Advisor
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Hero */}
        <section className="relative w-full overflow-hidden bg-surface py-space-xl">
          <div className="mx-auto max-w-[1440px] px-margin">
            <div className="grid grid-cols-1 items-center gap-space-xl lg:grid-cols-12">
              <div className="z-10 flex flex-col items-start gap-space-lg lg:col-span-7">
                <div className="inline-flex items-center gap-space-xs rounded-full bg-primary-fixed px-space-md py-space-xs font-label-sm text-label-sm font-semibold tracking-wider text-on-primary-fixed uppercase">
                  <Ms name="storefront" className="text-[14px]" />
                  Brand Storefront
                </div>
                <h1 className="font-headline-2xl text-headline-2xl tracking-tight text-on-surface">
                  {brand.name}
                </h1>
                <p className="max-w-xl font-body-xl text-body-xl text-on-surface-variant">
                  {brand.description ?? `Explore every ${brand.name} product in the ShopMind AI catalog.`}
                </p>
                <div className="grid w-full max-w-lg grid-cols-3 gap-space-md rounded-xl bg-surface-container-low px-space-md py-space-sm shadow-sm">
                  {stats.map((stat) => (
                    <div key={stat.label}>
                      <p className="font-label-sm text-label-sm text-on-surface-variant uppercase">{stat.label}</p>
                      <p
                        className={`mt-0.5 font-headline-sm text-headline-sm ${
                          stat.tone === "primary" ? "text-primary-container" : "text-on-surface"
                        }`}
                      >
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>
                <a
                  href="#brand-catalog"
                  className="inline-flex items-center gap-space-sm rounded-full bg-on-surface px-space-xl py-3.5 font-label-lg text-label-lg font-semibold text-on-primary shadow-md transition-all duration-200 hover:bg-tertiary"
                >
                  <span>Shop {brand.name}</span>
                  <Ms name="arrow_downward" className="text-[18px]" />
                </a>
              </div>

              <div className="relative lg:col-span-5">
                <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-primary-fixed/50 via-surface-container-low to-surface-container-high shadow-xl">
                  {brandMark("lg")}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Catalog */}
        <section id="brand-catalog" className="w-full scroll-mt-24 bg-surface py-space-xl">
          <div className="mx-auto max-w-[1440px] px-margin">
            <div className="mb-space-md flex flex-col gap-space-xs">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                The Catalog
              </span>
              <h2 className="font-headline-xl text-headline-xl text-on-surface">Shop {brand.name}</h2>
            </div>

            <div className="mb-space-lg flex flex-col items-center justify-between gap-space-md rounded-xl bg-surface-container-lowest p-space-md shadow-sm lg:flex-row">
              <form
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  patchQuery({ q: searchDraft.trim() || undefined });
                }}
                className="relative flex w-full items-center rounded-full bg-surface-container-low px-space-md py-space-xs lg:w-96"
              >
                <Ms name="search" className="mr-space-xs text-[18px] text-on-surface-variant" />
                <input
                  className="w-full bg-transparent font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                  placeholder={`Search ${brand.name} products...`}
                  aria-label={`Search ${brand.name} products`}
                  type="search"
                  value={searchDraft}
                  onChange={(e) => setSearchDraft(e.target.value)}
                />
              </form>
              <div className="flex w-full flex-wrap items-center justify-between gap-space-md lg:w-auto lg:justify-end">
                <span className="font-body-md text-body-md text-on-surface-variant" aria-live="polite">
                  Showing {rangeStart}–{rangeEnd} of {pagination.total}
                </span>
                <button
                  type="button"
                  onClick={() => setFilterOpen(true)}
                  className="rounded-full bg-surface-container-low px-space-md py-2 font-label-md text-label-md text-on-surface lg:hidden"
                >
                  Filters
                </button>
                <div className="flex items-center gap-space-xs">
                  <label
                    htmlFor="brand-sort"
                    className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase"
                  >
                    Sort by:
                  </label>
                  <select
                    id="brand-sort"
                    value={SORT_OPTIONS.some((o) => o.value === query.sort) ? query.sort : "relevance"}
                    onChange={(e) => patchQuery({ sort: e.target.value as ListingSort })}
                    className="cursor-pointer rounded-full border-0 bg-surface-container-low px-space-md py-2 font-label-md text-label-md text-on-surface focus:outline-none"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-1 rounded-full bg-surface-container-low p-1">
                  <button
                    type="button"
                    aria-label="Grid View"
                    aria-pressed={viewMode === "grid"}
                    onClick={() => setViewMode("grid")}
                    className={`rounded-full p-1.5 ${
                      viewMode === "grid"
                        ? "bg-surface-container-lowest text-primary-container shadow-xs"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <Ms name="grid_view" className="text-[18px]" />
                  </button>
                  <button
                    type="button"
                    aria-label="List View"
                    aria-pressed={viewMode === "list"}
                    onClick={() => setViewMode("list")}
                    className={`rounded-full p-1.5 ${
                      viewMode === "list"
                        ? "bg-surface-container-lowest text-primary-container shadow-xs"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <Ms name="view_list" className="text-[18px]" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 items-start gap-space-xl lg:grid-cols-12">
              <aside className="sticky top-32 hidden flex-col gap-space-lg rounded-2xl bg-surface-container-lowest p-space-lg shadow-sm lg:col-span-3 lg:flex">
                <div className="flex items-center justify-between pb-space-sm">
                  <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                    Refine Selection
                  </span>
                  {hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="font-label-sm text-label-sm text-primary-container hover:underline"
                    >
                      Reset All
                    </button>
                  ) : null}
                </div>
                <ListingFilters hideHeader query={query} facets={filterFacets} onChange={(patch) => patchQuery(patch)} />
              </aside>

              <div
                ref={listingRef}
                data-testid="product-listing"
                aria-busy={pagination.isLoading || pagination.isLoadingMore}
                className="scroll-mt-28 space-y-space-md lg:col-span-9"
              >
                {pagination.isLoading ? (
                  <PaginationSkeletonGrid
                    count={pagination.pageSize}
                    className="grid grid-cols-1 gap-space-md sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                  />
                ) : null}
                {!pagination.isLoading && pagination.total === 0 ? (
                  <EmptyState
                    title={hasActiveFilters ? "No matching products" : `No ${brand.name} products yet`}
                    description={
                      hasActiveFilters
                        ? "Try clearing filters to see the full brand catalog."
                        : "This brand has no published products right now."
                    }
                  />
                ) : null}
                <div
                  hidden={pagination.isLoading}
                  className={
                    viewMode === "grid"
                      ? "grid grid-cols-1 gap-space-md sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                      : "flex flex-col gap-space-md"
                  }
                >
                  {pagination.items.map((product) => {
                    const saved = isSaved(product.id);
                    const compareAt =
                      product.compareAtPrice && product.compareAtPrice.amount > product.price.amount
                        ? product.compareAtPrice
                        : undefined;
                    return (
                      <div
                        key={product.id}
                        className={`group flex justify-between overflow-hidden rounded-xl bg-surface-container-lowest shadow-sm transition-all duration-200 hover:shadow-md ${
                          viewMode === "list" ? "flex-row items-stretch" : "flex-col"
                        }`}
                      >
                        <div
                          className={`flex flex-col p-space-sm ${viewMode === "list" ? "flex-1 sm:flex-row sm:gap-space-md" : ""}`}
                        >
                          <div
                            className={`relative mb-space-sm overflow-hidden rounded-lg bg-surface-container ${
                              viewMode === "list" ? "aspect-square w-full shrink-0 sm:mb-0 sm:w-36" : "aspect-square w-full"
                            }`}
                          >
                            <Image
                              src={product.imageUrl}
                              alt={product.imageAlt}
                              fill
                              className="object-cover transition-transform duration-300 group-hover:scale-105"
                              sizes="(max-width: 640px) 100vw, 20vw"
                            />
                            {product.badges?.[0] ? (
                              <span className="absolute top-2 left-2 rounded-full bg-primary-container px-2 py-0.5 text-[10px] font-label-sm font-bold text-on-primary">
                                {product.badges[0]}
                              </span>
                            ) : null}
                            <button
                              type="button"
                              aria-label={saved ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
                              aria-pressed={saved}
                              onClick={() => toggle(product.id)}
                              className={`absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-lowest/85 backdrop-blur-md transition-colors hover:text-error ${
                                saved ? "text-error" : "text-on-surface-variant"
                              }`}
                            >
                              <Ms name="favorite" filled={saved} className="text-[16px]" />
                            </button>
                          </div>
                          <div>
                            <h3 className="mt-0.5 line-clamp-2 font-headline-sm text-headline-sm font-semibold text-on-surface transition-colors group-hover:text-primary-container">
                              <Link href={`/products/${product.slug}`}>{product.title}</Link>
                            </h3>
                            <div className="mt-space-sm flex items-baseline gap-1">
                              <span className="font-price-display text-price-display font-bold text-on-surface">
                                {formatMoney({ amount: product.price.amount, currency: product.price.currency })}
                              </span>
                              {compareAt ? (
                                <span className="font-label-sm text-label-sm text-on-surface-variant line-through">
                                  {formatMoney({ amount: compareAt.amount, currency: compareAt.currency })}
                                </span>
                              ) : null}
                            </div>
                            <p className={`mt-1 font-label-sm text-label-sm ${availabilityTone(product.availability)}`}>
                              {availabilityLabel(product)}
                            </p>
                          </div>
                        </div>
                        <div
                          className={`flex items-center gap-space-xs p-space-sm pt-0 ${
                            viewMode === "list" ? "shrink-0 self-end pr-space-sm pb-space-sm" : ""
                          }`}
                        >
                          <Link
                            href={`/products/${product.slug}`}
                            className="flex flex-1 items-center justify-center gap-1 rounded-full bg-on-surface px-space-md py-2 font-label-md text-label-md font-semibold text-on-primary transition-colors hover:bg-tertiary"
                          >
                            <Ms name="shopping_bag" className="text-[15px]" /> View Options
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {pagination.isLoadingMore ? (
                  <PaginationSkeletonGrid
                    count={getNextPageCount(pagination.highestLoadedPage, pagination.pageSize, pagination.total)}
                    className="grid grid-cols-1 gap-space-md sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                  />
                ) : null}

                <HybridPagination pagination={pagination} copy={paginationCopy.products} />
              </div>
            </div>
          </div>
        </section>

        {/* 4. AI Advisor */}
        <section id="ai-advisor" className="w-full bg-surface-container-low py-space-xl">
          <div className="mx-auto max-w-[1440px] px-margin">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-fixed/40 via-surface-container-lowest to-surface-container-low p-space-xl shadow-md">
              <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-primary-container/10 blur-3xl" />
              <div className="relative z-10 max-w-3xl">
                <div className="mb-space-sm inline-flex items-center gap-space-xs rounded-full bg-primary-container px-space-md py-1 font-label-sm text-label-sm tracking-wider text-on-primary uppercase shadow-sm">
                  <Ms name="auto_awesome" className="text-[16px]" />
                  ShopMind Concierge
                </div>
                <h2 className="mb-space-xs font-headline-xl text-headline-xl font-semibold tracking-tight text-on-surface">
                  Not sure which {brand.name} piece fits?
                </h2>
                <p className="mb-space-lg font-body-lg text-body-lg text-on-surface-variant">
                  Describe what you need and the concierge will help you narrow it down.
                </p>
                <form
                  action="/ai"
                  className="relative flex items-center rounded-full bg-surface-container-lowest p-space-xs shadow-md"
                >
                  <div className="mr-space-sm flex items-center pl-space-md text-primary-container">
                    <Ms name="auto_awesome" className="text-[22px]" />
                  </div>
                  <input
                    name="q"
                    className="flex-1 bg-transparent py-space-sm font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none"
                    placeholder={`Ask about ${brand.name} products...`}
                    aria-label={`Ask the concierge about ${brand.name}`}
                    type="text"
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="flex items-center gap-space-xs rounded-full bg-primary-container px-space-lg py-space-sm font-label-lg text-label-lg font-semibold text-on-primary shadow-sm transition-all duration-200 hover:bg-primary"
                  >
                    <span>Consult AI</span>
                    <Ms name="send" className="text-[18px]" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Assurance */}
        <section className="mx-auto w-full max-w-[1440px] px-margin py-space-xl">
          <div className="grid grid-cols-1 gap-gutter rounded-xl bg-surface-container-lowest p-space-xl shadow-sm md:grid-cols-2 lg:grid-cols-4">
            {catalogAssurancePoints.map((pillar, index) => (
              <div key={pillar.title} className="flex items-start gap-space-md">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary">
                  <Ms name={TRUST_ICONS[index] ?? "verified_user"} className="text-[20px]" />
                </div>
                <div>
                  <h3 className="mb-1 font-headline-sm text-headline-sm font-semibold text-on-surface">
                    {pillar.title}
                  </h3>
                  <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant">
                    {pillar.href ? (
                      <Link href={pillar.href} className="underline-offset-4 hover:text-primary hover:underline">
                        {pillar.description}
                      </Link>
                    ) : (
                      pillar.description
                    )}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <FilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        query={query}
        facets={filterFacets}
        onChange={(patch) => patchQuery(patch)}
      />
    </main>
  );
}
