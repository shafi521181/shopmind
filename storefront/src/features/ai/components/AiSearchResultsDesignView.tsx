"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { aiSearchDesignFixture as data } from "@/data/fixtures/ai-search-design";
import type { Brand, ListingSort, PaginatedProductResponse } from "@/types/catalog";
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
import { ActiveFilterChips } from "@/features/catalog/components/ActiveFilterChips";
import { FilterDrawer } from "@/features/catalog/components/FilterDrawer";
import { ListingFilters } from "@/features/catalog/components/ListingFilters";
import { VisualSearchControl } from "@/features/ai/components/VisualSearchControl";

const SORT_OPTIONS: { value: ListingSort; label: string }[] = [
  { value: "relevance", label: "Best Match" },
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

const NO_DEFAULTS = {};
const TRUST_ICONS = ["price_check", "inventory_2", "local_shipping", "support_agent"] as const;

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
      style={filled ? { fontVariationSettings: "'FILL' 1" } : undefined}
      aria-hidden
     data-ms={name} />
  );
}

/** Search results over the live catalog (`q` + filters). Summary cards reflect the real query and facets. */
export function AiSearchResultsDesignView({
  initial,
  brands,
}: {
  initial: PaginatedProductResponse;
  brands: Brand[];
}) {
  const { query: listingQuery, patchQuery, pagination, listingRef, facets } = useProductListing(
    initial,
    NO_DEFAULTS,
  );
  const { isSaved, toggle } = useWishlist();
  const [query, setQuery] = useState<string>(listingQuery.q ?? "");
  const [submittedQ, setSubmittedQ] = useState(listingQuery.q);
  if (submittedQ !== listingQuery.q) {
    setSubmittedQ(listingQuery.q);
    setQuery(listingQuery.q ?? "");
  }
  const [filterOpen, setFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const brandNames = useMemo(() => new Map(brands.map((b) => [b.id, b.name])), [brands]);
  const resultCards = useMemo(
    () =>
      pagination.items.map((p) => ({
        id: p.id,
        slug: p.slug,
        imageUrl: p.imageUrl,
        imageAlt: p.imageAlt,
        badge: p.badges?.[0],
        brand: brandNames.get(p.brandId) ?? "",
        name: p.title,
        price: formatMoney({ amount: p.price.amount, currency: p.price.currency }),
        comparePrice:
          p.compareAtPrice && p.compareAtPrice.amount > p.price.amount
            ? formatMoney({ amount: p.compareAtPrice.amount, currency: p.compareAtPrice.currency })
            : undefined,
        availability: p.availability,
        availabilityLabel: availabilityLabel(p),
      })),
    [pagination.items, brandNames],
  );
  const rangeStart = pagination.total === 0 ? 0 : (pagination.startPage - 1) * pagination.pageSize + 1;
  const rangeEnd = pagination.total === 0 ? 0 : rangeStart + pagination.items.length - 1;
  const activeFilterCount =
    (listingQuery.brand?.length ?? 0) +
    (listingQuery.availability?.length ?? 0) +
    (listingQuery.minPrice != null || listingQuery.maxPrice != null ? 1 : 0) +
    Object.values(listingQuery.attributes ?? {}).reduce((n, v) => n + v.length, 0);
  const submitSearch = () => patchQuery({ q: query.trim() || undefined });
  const clearFilters = () =>
    patchQuery({
      q: undefined,
      category: undefined,
      brand: [],
      availability: [],
      minPrice: undefined,
      maxPrice: undefined,
      attributes: undefined,
    });

  const categoryOptions = useMemo(
    () =>
      (facets.find((f) => f.key === "category")?.options ?? [])
        .filter((o) => (o.count ?? 0) > 0)
        .sort((a, b) => (b.count ?? 0) - (a.count ?? 0)),
    [facets],
  );
  const priceFacet = facets.find((f) => f.key === "price");
  const summaryCards = [
    { label: "Searching For", icon: "search", value: listingQuery.q ? `“${listingQuery.q}”` : "All products" },
    { label: "Matches", icon: "inventory_2", value: String(pagination.total) },
    { label: "Top Category", icon: "category", value: categoryOptions[0]?.label ?? "—" },
    {
      label: "Price Range",
      icon: "payments",
      value:
        priceFacet?.min != null && priceFacet.max != null && pagination.total > 0
          ? `${formatMoney({ amount: priceFacet.min })} – ${formatMoney({ amount: priceFacet.max })}`
          : "—",
    },
  ];

  return (
    <main className="min-h-[calc(100vh-20rem)] w-full bg-surface">
      <div className="flex w-full flex-col">
        {/* Top Breadcrumb & Intent Header Area */}
        <section className="mx-auto w-full max-w-[1440px] px-margin-sm pb-6 lg:px-margin">
          <nav className="flex select-none items-center gap-2 py-4 font-label-md text-label-md text-on-surface-variant">
            <Link href="/" className="transition-colors hover:text-primary">
              Home
            </Link>
            <span className="opacity-40">/</span>
            {listingQuery.q ? (
              <>
                <Link href="/search" className="transition-colors hover:text-primary">
                  Search Discovery
                </Link>
                <span className="opacity-40">/</span>
                <span className="max-w-md truncate font-semibold text-on-surface">“{listingQuery.q}”</span>
              </>
            ) : (
              <span className="font-semibold text-on-surface">Search Discovery</span>
            )}
          </nav>

          <div className="relative overflow-hidden rounded-2xl bg-surface-container-lowest p-8 shadow-[0px_4px_24px_-4px_rgba(23,23,23,0.04)] lg:p-10">
            <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-primary-container/5 blur-3xl" />
            <div className="mx-auto flex max-w-4xl flex-col items-center space-y-4 text-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary-container/10 px-3 py-1 font-label-sm text-label-sm tracking-wider text-primary-container uppercase">
                <Ms name="auto_awesome" className="text-[14px]" />
                {data.hero.badge}
              </div>
              <h1 className="font-headline-2xl text-headline-2xl tracking-tight text-on-surface">
                {data.hero.title}
              </h1>
              <p className="max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
                Search by product, brand, or material. Results, prices, and stock status come
                straight from the store catalog.
              </p>

              <form
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  submitSearch();
                }}
                className="relative mt-4 flex min-w-0 items-center gap-2 self-stretch rounded-full bg-surface p-2 pl-4 shadow-[0px_8px_30px_-6px_rgba(23,23,23,0.06)] max-xl:mr-[6.75rem] sm:gap-3 sm:pl-6"
              >
                <Ms name="auto_awesome" className="text-[24px] text-primary-container" />
                <input
                  className="min-w-0 flex-1 border-0 bg-transparent font-body-lg text-body-lg text-on-surface outline-none placeholder:text-outline"
                  placeholder={data.hero.placeholder}
                  type="search"
                  aria-label="Search products"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {query ? (
                  <button
                    type="button"
                    aria-label="Clear Search"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-outline transition-colors hover:text-on-surface"
                    onClick={() => setQuery("")}
                  >
                    <Ms name="close" className="text-[18px]" />
                  </button>
                ) : null}
                <button
                  type="submit"
                  aria-label="Search"
                  className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-primary-container px-3 font-label-lg text-label-lg text-on-primary shadow-md transition-all hover:bg-primary xl:px-6"
                >
                  <span className="hidden xl:inline">Search</span>
                  <Ms name="arrow_forward" className="text-[18px]" aria-hidden />
                </button>
              </form>

              <div className="w-full max-w-3xl pt-4">
                <VisualSearchControl />
              </div>

              <div className="flex items-center gap-2 pt-3">
                <span className="flex items-center gap-2 rounded-full bg-primary-container/10 px-4 py-2 font-label-md text-label-md font-semibold text-primary-container shadow-sm">
                  <span className="h-2 w-2 rounded-full bg-primary-container" />
                  {pagination.total} {listingQuery.q ? (pagination.total === 1 ? "match" : "matches") : "products"} in the live catalog
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Search summary (real query + facets) */}
        <section className="mx-auto w-full max-w-[1440px] px-margin-sm pb-10 lg:px-margin">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-primary-fixed/30 p-6 shadow-[0px_4px_20px_-2px_rgba(86,52,217,0.06)] lg:flex-row lg:items-center lg:p-8">
            <div className="flex-1 space-y-4">
              <div className="flex items-center gap-2 font-label-sm text-label-sm font-semibold tracking-wider text-primary-container uppercase">
                <Ms name="psychology" className="text-[16px]" />
                Your Search at a Glance
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {summaryCards.map((card) => (
                  <div key={card.label} className="rounded-xl bg-surface-container-lowest p-3.5 shadow-sm">
                    <span className="mb-1 block font-label-sm text-label-sm text-on-surface-variant">
                      {card.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <Ms name={card.icon} className="text-[18px] text-primary-container" />
                      <span className="truncate font-label-lg text-label-lg font-semibold text-on-surface">
                        {card.value}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex min-w-[240px] flex-col items-start gap-3 lg:items-end">
              <button
                type="button"
                onClick={() => setFilterOpen(true)}
                className="flex items-center gap-2 rounded-full bg-surface-container-lowest px-5 py-2.5 font-label-md text-label-md font-semibold text-on-surface shadow-sm transition-shadow hover:shadow"
              >
                <Ms name="tune" className="text-[18px] text-primary-container" />
                Refine Filters
              </button>
              {categoryOptions.length > 1 ? (
                <div className="flex flex-wrap justify-start gap-1.5 lg:justify-end">
                  {categoryOptions.slice(0, 3).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => patchQuery({ category: option.value })}
                      className="rounded-full bg-surface-container-lowest px-2.5 py-1 font-label-sm text-label-sm text-primary-container transition-colors hover:bg-primary-container hover:text-on-primary"
                    >
                      + {option.label} ({option.count})
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </section>

        {/* Search Results Toolbar */}
        <section className="mx-auto w-full max-w-[1440px] px-margin-sm pb-6 lg:px-margin">
          <div className="flex flex-col items-start justify-between gap-4 rounded-xl bg-surface-container-lowest p-4 shadow-sm md:flex-row md:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-2 font-body-md text-body-md text-on-surface-variant" aria-live="polite">
                Showing{" "}
                <span className="font-semibold text-on-surface">
                  {rangeStart}–{rangeEnd}
                </span>{" "}
                of {pagination.total} {listingQuery.q ? `results for “${listingQuery.q}”` : "products"}
              </span>
              <ActiveFilterChips
                query={listingQuery}
                facets={facets}
                onClearAll={clearFilters}
                onRemove={(patch) => patchQuery(patch)}
              />
              <button
                type="button"
                onClick={() => setFilterOpen(true)}
                className="rounded-full bg-surface-container px-3 py-1 font-label-sm text-label-sm text-on-surface lg:hidden"
              >
                Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
              </button>
            </div>
            <div className="flex w-full items-center justify-between gap-4 md:w-auto md:justify-end">
              <div className="flex items-center rounded-lg bg-surface-container p-1">
                <button
                  type="button"
                  aria-label="Grid View"
                  aria-pressed={viewMode === "grid"}
                  className={`flex h-8 w-8 items-center justify-center rounded ${
                    viewMode === "grid"
                      ? "bg-surface-container-lowest text-on-surface shadow-xs"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                  onClick={() => setViewMode("grid")}
                >
                  <Ms name="grid_view" className="text-[18px]" />
                </button>
                <button
                  type="button"
                  aria-label="List View"
                  aria-pressed={viewMode === "list"}
                  className={`flex h-8 w-8 items-center justify-center rounded ${
                    viewMode === "list"
                      ? "bg-surface-container-lowest text-on-surface shadow-xs"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                  onClick={() => setViewMode("list")}
                >
                  <Ms name="view_list" className="text-[18px]" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden font-label-sm text-label-sm text-outline sm:inline">Sort:</span>
                <div className="relative">
                  <select
                    aria-label="Sort results"
                    value={SORT_OPTIONS.some((o) => o.value === listingQuery.sort) ? listingQuery.sort : "relevance"}
                    onChange={(e) => patchQuery({ sort: e.target.value as ListingSort })}
                    className="cursor-pointer appearance-none rounded-lg bg-surface-container py-1.5 pr-8 pl-3 font-label-sm text-label-sm text-on-surface outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <Ms
                    name="expand_more"
                    className="pointer-events-none absolute top-2 right-2 text-[16px] text-outline"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Filters + Product Grid */}
        <section className="mx-auto w-full max-w-[1440px] px-margin-sm pb-16 lg:px-margin">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <aside className="hidden space-y-6 rounded-2xl bg-surface-container-lowest p-6 shadow-sm lg:col-span-3 lg:block">
              <div className="flex items-center justify-between border-b-0 pb-3">
                <h2 className="flex items-center gap-2 font-headline-sm text-headline-sm text-on-surface">
                  <Ms name="filter_list" className="text-[20px]" /> Filters
                </h2>
                {activeFilterCount > 0 ? (
                  <span className="rounded-full bg-primary-fixed/40 px-2 py-0.5 font-label-sm text-label-sm font-semibold text-primary-container">
                    {activeFilterCount}
                  </span>
                ) : null}
              </div>
              <ListingFilters hideHeader query={listingQuery} facets={facets} onChange={(patch) => patchQuery(patch)} />
            </aside>

            <div
              ref={listingRef}
              data-testid="product-listing"
              aria-busy={pagination.isLoading || pagination.isLoadingMore}
              className="scroll-mt-28 space-y-6 lg:col-span-9"
            >
              {pagination.isLoading ? (
                <PaginationSkeletonGrid
                  count={pagination.pageSize}
                  className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
                />
              ) : null}
              {!pagination.isLoading && pagination.total === 0 ? (
                <EmptyState
                  title="No products found for your search."
                  description="Try another search or clear filters. Results come only from the catalog."
                />
              ) : null}
              <div
                hidden={pagination.isLoading}
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
                    : "grid grid-cols-1 gap-6"
                }
              >
                {resultCards.map((product) => {
                  const saved = isSaved(product.id);
                  return (
                    <div
                      key={product.id}
                      className="group flex flex-col justify-between rounded-2xl bg-surface-container-lowest p-5 shadow-[0px_4px_20px_-2px_rgba(23,23,23,0.03)] transition-shadow hover:shadow-md"
                    >
                      <div>
                        <div className="relative mb-4 aspect-[4/5] overflow-hidden rounded-xl bg-surface-container-low">
                          <Image
                            src={product.imageUrl}
                            alt={product.imageAlt}
                            fill
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 40vw, 25vw"
                          />
                          <button
                            type="button"
                            aria-label={saved ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
                            aria-pressed={saved}
                            onClick={() => toggle(product.id)}
                            className={`absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-lowest/80 backdrop-blur-md transition-colors hover:text-error ${
                              saved ? "text-error" : "text-outline"
                            }`}
                          >
                            <Ms name="favorite" filled={saved} className="text-[18px]" />
                          </button>
                          {product.badge ? (
                            <div className="absolute bottom-3 left-3 rounded bg-surface-container-lowest/90 px-2 py-0.5 text-[10px] font-bold tracking-wider text-on-surface uppercase backdrop-blur-md">
                              {product.badge}
                            </div>
                          ) : null}
                        </div>
                        <div className="mb-1 font-label-sm text-label-sm tracking-wider text-outline uppercase">
                          {product.brand}
                        </div>
                        <h3 className="font-headline-sm text-headline-sm text-on-surface transition-colors group-hover:text-primary">
                          <Link href={`/products/${product.slug}`}>{product.name}</Link>
                        </h3>
                        <div className="my-2 flex items-baseline gap-2">
                          <span className="font-price-display text-price-display text-on-surface">
                            {product.price}
                          </span>
                          {product.comparePrice ? (
                            <span className="font-body-md text-body-md text-outline line-through">
                              {product.comparePrice}
                            </span>
                          ) : null}
                        </div>
                        <p className={`font-label-sm text-label-sm ${availabilityTone(product.availability)}`}>
                          {product.availabilityLabel}
                        </p>
                      </div>
                      <div className="space-y-2 border-t-0 pt-3">
                        <Link
                          href={`/products/${product.slug}`}
                          className="flex w-full items-center justify-center gap-1.5 rounded-full bg-inverse-surface px-3 py-2 font-label-md text-label-md text-inverse-on-surface transition-colors hover:bg-neutral-800"
                        >
                          <Ms name="shopping_bag" className="text-[16px]" /> View Options
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>

              {pagination.isLoadingMore ? (
                <PaginationSkeletonGrid
                  count={getNextPageCount(pagination.highestLoadedPage, pagination.pageSize, pagination.total)}
                  className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
                />
              ) : null}

              <HybridPagination pagination={pagination} copy={paginationCopy.searchResults} />
            </div>
          </div>
        </section>

        {/* Refinement & concierge */}
        <section className="mx-auto w-full max-w-[1440px] px-margin-sm pb-16 lg:px-margin">
          <div className="flex flex-col items-center justify-between gap-8 rounded-2xl bg-surface-container p-8 md:flex-row lg:p-10">
            <div className="max-w-xl space-y-3">
              <div className="flex items-center gap-2 font-label-sm text-label-sm font-semibold tracking-wider text-primary-container uppercase">
                <Ms name="tune" className="text-[18px]" /> {data.refine.eyebrow}
              </div>
              <h2 className="font-headline-lg text-headline-lg text-on-surface">{data.refine.title}</h2>
              <p className="font-body-lg text-body-lg text-on-surface-variant">
                Narrow the results with filters, try a broader term, or browse the full catalog.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                {listingQuery.q ? (
                  <button
                    type="button"
                    className="flex items-center gap-1 rounded-full bg-surface-container-lowest px-3.5 py-1.5 font-label-sm text-label-sm text-on-surface shadow-xs transition-colors hover:text-primary"
                    onClick={clearFilters}
                  >
                    <Ms name="arrow_forward" className="text-[14px] text-primary-container" /> Clear search &amp; filters
                  </button>
                ) : null}
                <Link
                  href="/shop"
                  className="flex items-center gap-1 rounded-full bg-surface-container-lowest px-3.5 py-1.5 font-label-sm text-label-sm text-on-surface shadow-xs transition-colors hover:text-primary"
                >
                  <Ms name="arrow_forward" className="text-[14px] text-primary-container" /> Browse the full catalog
                </Link>
                <Link
                  href="/deals"
                  className="flex items-center gap-1 rounded-full bg-surface-container-lowest px-3.5 py-1.5 font-label-sm text-label-sm text-on-surface shadow-xs transition-colors hover:text-primary"
                >
                  <Ms name="arrow_forward" className="text-[14px] text-primary-container" /> See current deals
                </Link>
              </div>
            </div>
            <div className="w-full space-y-3 rounded-xl bg-surface-container-lowest p-5 shadow-sm md:w-80">
              <span className="block font-label-md text-label-md font-semibold text-on-surface">
                Prefer to ask?
              </span>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Describe what you need to the ShopMind concierge, or contact the store team.
              </p>
              <Link
                href="/ai"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-primary-container px-4 py-2.5 font-label-md text-label-md font-semibold text-on-primary transition-colors hover:bg-primary"
              >
                <Ms name="support_agent" className="text-[16px]" />
                Ask the Concierge
              </Link>
            </div>
          </div>
        </section>

        {/* Trust strip */}
        <section className="mx-auto w-full max-w-[1440px] px-margin-sm pb-20 lg:px-margin">
          <div className="grid grid-cols-1 gap-6 divide-y rounded-2xl bg-surface-container-lowest p-6 shadow-sm sm:grid-cols-2 lg:grid-cols-4 lg:divide-y-0 lg:divide-x-0">
            {catalogAssurancePoints.map((item, index) => (
              <div key={item.title} className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-fixed/30 text-primary-container">
                  <Ms name={TRUST_ICONS[index] ?? "verified_user"} className="text-[24px]" />
                </div>
                <div>
                  <h3 className="font-label-lg text-label-lg font-semibold text-on-surface">{item.title}</h3>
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
        </section>
      </div>

      <FilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        query={listingQuery}
        facets={facets}
        onChange={(patch) => patchQuery(patch)}
      />
    </main>
  );
}
