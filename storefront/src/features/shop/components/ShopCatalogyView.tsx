"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTracking } from "@/components/tracking/TrackingProvider";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Columns3,
  Grid2x2,
  LayoutGrid,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  SlidersHorizontal,
} from "@/components/icons";
import { catalogAssurancePoints } from "@/features/catalog/lib/catalog-assurance";
import {
  shopCatalogyFixture,
  type ShopCatalogyProduct,
} from "@/data/fixtures/shop-catalogy";
import type { Brand, Category, ListingSort, PaginatedProductResponse } from "@/types/catalog";
import {
  HybridPagination,
  PaginationSkeletonGrid,
  paginationCopy,
} from "@/components/pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { getNextPageCount } from "@/lib/pagination-utils";
import { useProductListing } from "@/features/catalog/hooks/useProductListing";
import { buildCatalogLookups, productToCatalogyCard } from "@/features/catalog/lib/design-card-mappers";
import { ActiveFilterChips } from "@/features/catalog/components/ActiveFilterChips";
import { FilterDrawer } from "@/features/catalog/components/FilterDrawer";
import { ListingFilters } from "@/features/catalog/components/ListingFilters";
import { CatalogyProductCard } from "./CatalogyProductCard";
import { CatalogyQuickView } from "./CatalogyQuickView";

const data = shopCatalogyFixture;

const SORT_OPTIONS: { value: ListingSort; label: string }[] = [
  { value: "relevance", label: "Curated: Recommended" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "newest", label: "Newest Vault Additions" },
];

const NO_DEFAULTS = {};

const trustIcons = [CheckCircle2, Truck, ShieldCheck, Sparkles] as const;

export function ShopCatalogyView({
  initial,
  brands,
  categories,
}: {
  initial: PaginatedProductResponse;
  brands: Brand[];
  categories: Category[];
}) {
  const { query, patchQuery, pagination, listingRef, facets } = useProductListing(initial, NO_DEFAULTS);
  const router = useRouter();
  const tracking = useTracking();
  const [filterOpen, setFilterOpen] = useState(false);
  const [density, setDensity] = useState<"3" | "4">("4");
  const [aiQuery, setAiQuery] = useState("");
  const [quickView, setQuickView] = useState<ShopCatalogyProduct | null>(null);

  const inStockCount = useMemo(() => {
    const options = facets.find((f) => f.key === "availability")?.options;
    if (!options || query.availability?.length) return null;
    return options
      .filter((o) => o.value === "in_stock" || o.value === "low_stock")
      .reduce((sum, o) => sum + (o.count ?? 0), 0);
  }, [facets, query.availability]);
  const categoryCounts = useMemo(
    () =>
      (facets.find((f) => f.key === "category")?.options ?? [])
        .filter((o) => (o.count ?? 0) > 0)
        .sort((a, b) => (b.count ?? 0) - (a.count ?? 0)),
    [facets],
  );

  const lookups = useMemo(() => buildCatalogLookups(brands, categories), [brands, categories]);
  const products = useMemo(
    () => pagination.items.map((p) => productToCatalogyCard(p, lookups)),
    [pagination.items, lookups],
  );

  useEffect(() => {
    if (products.length === 0) return;
    void tracking.track("view_item_list", {
      item_list_id: "shop_catalog",
      item_list_name: "Shop catalog",
      items: products.slice(0, 20).map((p) => ({
        item_id: String(p.id),
        item_name: p.title,
        quantity: 1,
        price: p.price,
      })),
      currency: "BDT",
    });
  }, [products, tracking]);

  const onSelectProduct = (product: ShopCatalogyProduct) => {
    void tracking.track("select_item", {
      item_list_id: "shop_catalog",
      item_list_name: "Shop catalog",
      items: [
        {
          item_id: String(product.id),
          item_name: product.title,
          quantity: 1,
          price: product.price,
        },
      ],
      currency: "BDT",
      value: product.price,
    });
  };

  const pillars = useMemo(() => categories.filter((c) => !c.parentId), [categories]);
  const activeCategory = query.category ?? "";

  const row1 = products.slice(0, 4);
  const row2 = products.slice(4, 8);
  const row3 = products.slice(8);

  const gridCols =
    density === "3"
      ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-space-md"
      : "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-space-md";

  const activeFilterCount =
    (query.brand?.length ?? 0) +
    (query.availability?.length ?? 0) +
    (query.minPrice != null || query.maxPrice != null ? 1 : 0) +
    Object.values(query.attributes ?? {}).reduce((n, v) => n + v.length, 0);

  const clearFilters = () =>
    patchQuery({
      q: undefined,
      brand: [],
      availability: [],
      minPrice: undefined,
      maxPrice: undefined,
      attributes: undefined,
    });

  const rangeStart = pagination.total === 0 ? 0 : (pagination.startPage - 1) * pagination.pageSize + 1;
  const rangeEnd = pagination.total === 0 ? 0 : rangeStart + pagination.items.length - 1;

  return (
    <>
      <main className="min-h-[calc(100vh-280px)] w-full bg-surface">
        <div className="flex w-full flex-col">
          {/* BREADCRUMB & EDITORIAL INTRO */}
          <section className="mx-auto w-full max-w-[1440px] px-margin-sm pt-space-md pb-space-lg md:px-margin">
            <div className="mb-space-md flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant">
              <Link href="/" className="transition-colors hover:text-primary">
                Home
              </Link>
              <span>/</span>
              <Link href="/shop" className="transition-colors hover:text-primary">
                Shop
              </Link>
              <span>/</span>
              <span className="font-semibold text-on-surface">All Products</span>
              <span className="ml-space-xs rounded-full bg-surface-container-high px-2 py-0.5 font-label-sm text-label-sm text-on-surface">
                {pagination.total} Items Curated
              </span>
            </div>

            <div className="grid grid-cols-1 items-center gap-gutter rounded-xl bg-surface-container-lowest p-space-lg shadow-sm md:p-space-xl lg:grid-cols-12">
              <div className="flex flex-col justify-center space-y-space-md lg:col-span-6">
                <div className="flex items-center gap-space-xs font-label-sm text-label-sm uppercase tracking-widest text-primary">
                  <Sparkles className="h-4 w-4" strokeWidth={1.6} />
                  <span>{data.hero.eyebrow}</span>
                </div>
                <h1 className="font-headline-2xl text-headline-xl leading-tight font-semibold tracking-tight text-on-surface md:text-headline-2xl">
                  Discover Something{" "}
                  <span className="font-normal italic">{data.hero.titleEmphasis}</span>.
                </h1>
                <p className="max-w-xl font-body-lg text-body-lg text-on-surface-variant">
                  {data.hero.description}
                </p>
                <div className="flex flex-wrap items-center gap-space-md pt-space-xs">
                  <div className="flex items-center gap-2 rounded-full bg-surface-container-low px-3 py-1.5 font-label-md text-label-md text-on-surface">
                    <span className="h-2 w-2 animate-ping rounded-full bg-secondary-container" />
                    <span>
                      {inStockCount != null
                        ? `${inStockCount} of ${pagination.total} available now`
                        : `${pagination.total} products in the catalog`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-label-md text-label-md text-on-surface-variant">
                    <CheckCircle2 className="h-[18px] w-[18px] text-primary" strokeWidth={1.6} />
                    <span>Prices &amp; stock from the live catalog</span>
                  </div>
                </div>
              </div>

              <div className="relative grid grid-cols-2 gap-space-md lg:col-span-6">
                {data.hero.montage.map((tile, index) => (
                  <div
                    key={tile.title}
                    className={`group relative aspect-[4/5] overflow-hidden rounded-lg shadow-md ${
                      index === 1 ? "mt-6" : ""
                    }`}
                  >
                    <Image
                      src={tile.imageUrl}
                      alt={tile.imageAlt}
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                      sizes="(max-width: 1024px) 50vw, 25vw"
                      priority={index === 0}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-inverse-surface/60 via-transparent to-transparent" />
                    <div className="absolute right-3 bottom-3 left-3 text-surface-container-lowest">
                      <span className="block font-label-sm text-label-sm uppercase tracking-wider opacity-80">
                        {tile.label}
                      </span>
                      <span className="font-headline-sm text-headline-sm font-medium">
                        {tile.title}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* HORIZONTAL VISUAL CATEGORY CAROUSEL */}
          <section className="mx-auto w-full max-w-[1440px] px-margin-sm py-space-sm md:px-margin">
            <div className="mb-space-sm flex items-center justify-between">
              <span className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                Curation Pillars
              </span>
              <Link
                href="/shop"
                className="flex cursor-pointer items-center gap-1 font-label-sm text-label-sm text-primary hover:underline"
              >
                <span>View all disciplines</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
              </Link>
            </div>
            <div className="flex min-w-0 max-w-full items-center gap-space-md overflow-x-auto overscroll-x-contain pb-space-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {[{ id: "all", slug: "", title: "All Disciplines", imageUrl: undefined as string | undefined }, ...pillars].map((cat) => {
                const isAll = cat.slug === "";
                const active = activeCategory === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => patchQuery({ category: cat.slug || undefined })}
                    className={`flex items-center gap-space-sm whitespace-nowrap rounded-full font-label-md text-label-md shadow-sm transition-all ${
                      active && isAll
                        ? "bg-on-surface px-5 py-2.5 font-semibold text-surface-container-lowest hover:opacity-95"
                        : active
                          ? "bg-surface-container px-4 py-2 font-semibold text-on-surface ring-1 ring-primary"
                          : "bg-surface-container-lowest px-4 py-2 text-on-surface hover:bg-surface-container"
                    }`}
                  >
                    {isAll ? (
                      <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={1.6} />
                    ) : cat.imageUrl ? (
                      <div className="h-6 w-6 flex-shrink-0 overflow-hidden rounded-full">
                        <Image
                          src={cat.imageUrl}
                          alt=""
                          width={24}
                          height={24}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : null}
                    <span>{cat.title}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* SIGNATURE AI SMART DISCOVERY BAR */}
          <section className="mx-auto my-space-md w-full max-w-[1440px] px-margin-sm md:px-margin">
            <div className="relative overflow-hidden rounded-xl bg-primary-fixed/20 p-space-lg shadow-sm">
              <div className="mb-space-md flex flex-col justify-between gap-space-sm md:flex-row md:items-center">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-on-primary shadow-sm">
                    <Sparkles className="h-[18px] w-[18px]" strokeWidth={1.6} />
                  </span>
                  <div>
                    <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                      {data.aiBar.title}
                    </h2>
                    <p className="font-body-md text-body-md text-on-surface-variant">
                      {data.aiBar.description}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 self-start rounded-full bg-surface-container-lowest px-3 py-1.5 font-label-sm text-label-sm text-on-surface-variant shadow-sm md:self-auto">
                  <span className="h-2 w-2 rounded-full bg-primary" />
                  <span>{data.aiBar.contextChip}</span>
                </div>
              </div>
              <form
                role="search"
                className="relative mb-space-sm flex w-full items-center"
                onSubmit={(e) => {
                  e.preventDefault();
                  const q = aiQuery.trim();
                  if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
                }}
              >
                <Sparkles className="pointer-events-none absolute left-4 h-[22px] w-[22px] text-primary" strokeWidth={1.6} />
                <input
                  className="w-full rounded-full bg-surface-container-lowest py-3.5 pr-32 pl-12 font-body-md text-body-md text-on-surface shadow-sm placeholder:text-on-surface-variant/70 focus:ring-2 focus:ring-primary/20 focus:outline-none"
                  placeholder={data.aiBar.placeholder}
                  aria-label="Ask ShopMind Concierge"
                  type="text"
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                />
                <div className="absolute right-2 flex items-center gap-1">
                  <button
                    type="submit"
                    className="rounded-full bg-primary px-5 py-2 font-label-md text-label-md font-semibold text-on-primary shadow-sm transition-all hover:bg-primary-container"
                  >
                    Inquire
                  </button>
                </div>
              </form>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                  {data.aiBar.tryAskingLabel}
                </span>
                {data.aiBar.promptChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setAiQuery(chip)}
                    className="flex items-center gap-1 rounded-full bg-surface-container-lowest px-3 py-1 font-label-sm text-label-sm text-on-surface shadow-sm transition-colors hover:bg-surface-container"
                  >
                    <Search className="h-3.5 w-3.5 text-primary" strokeWidth={1.6} />
                    <span>{chip}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* PRODUCT LISTING TOOLBAR & ACTIVE FILTERS */}
          <section className="mx-auto w-full max-w-[1440px] px-margin-sm pt-space-sm pb-space-xs md:px-margin">
            <div className="flex flex-col justify-between gap-space-md pb-space-sm md:flex-row md:items-center">
              <div className="flex items-center gap-space-sm">
                <span className="font-body-md text-body-md font-medium text-on-surface-variant">
                  Showing{" "}
                  <strong className="text-on-surface">
                    {rangeStart}–{rangeEnd}
                  </strong>{" "}
                  of {pagination.total} curated pieces
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-outline-variant" />
                <span className="font-label-sm text-label-sm font-bold uppercase tracking-wider text-primary">
                  {data.toolbar.vaultLabel}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-space-md">
                <div className="hidden items-center rounded-full bg-surface-container-lowest p-1 shadow-sm sm:flex">
                  <button
                    type="button"
                    title="3 Column Display"
                    onClick={() => setDensity("3")}
                    className={`rounded-full p-1.5 ${
                      density === "3"
                        ? "bg-surface-container font-bold text-on-surface"
                        : "text-on-surface-variant hover:bg-surface-container"
                    }`}
                  >
                    <Columns3 className="h-[18px] w-[18px]" strokeWidth={1.6} />
                  </button>
                  <button
                    type="button"
                    title="4 Column Grid (Active)"
                    onClick={() => setDensity("4")}
                    className={`rounded-full p-1.5 ${
                      density === "4"
                        ? "bg-surface-container font-bold text-on-surface"
                        : "text-on-surface-variant hover:bg-surface-container"
                    }`}
                  >
                    <Grid2x2 className="h-[18px] w-[18px]" strokeWidth={1.6} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setFilterOpen(true)}
                  className="flex items-center gap-1.5 rounded-full bg-surface-container-lowest px-4 py-2 font-label-md text-label-md text-on-surface shadow-sm transition-colors hover:bg-surface-container lg:hidden"
                >
                  <SlidersHorizontal className="h-[18px] w-[18px] text-primary" strokeWidth={1.6} />
                  <span>Filters</span>
                  {activeFilterCount > 0 ? (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary font-label-sm text-label-sm font-bold text-on-primary">
                      {activeFilterCount}
                    </span>
                  ) : null}
                </button>
                <div className="relative">
                  <label className="sr-only" htmlFor="shop-sort">
                    Sort catalog
                  </label>
                  <select
                    id="shop-sort"
                    aria-label="Sort catalog"
                    value={SORT_OPTIONS.some((o) => o.value === query.sort) ? query.sort : "relevance"}
                    onChange={(e) => patchQuery({ sort: e.target.value as ListingSort })}
                    className="cursor-pointer appearance-none rounded-full bg-surface-container-lowest py-2 pr-9 pl-4 font-label-md text-label-md text-on-surface shadow-sm focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-[18px] w-[18px] -translate-y-1/2 text-on-surface-variant" strokeWidth={1.6} aria-hidden />
                </div>
              </div>
            </div>

            <div className="py-2">
              <ActiveFilterChips
                query={query}
                facets={facets}
                onClearAll={clearFilters}
                onRemove={(patch) => patchQuery(patch)}
              />
            </div>
          </section>

          {/* SPLIT CATALOG LAYOUT */}
          <section className="mx-auto w-full max-w-[1440px] px-margin-sm py-space-md md:px-margin">
            <div className="grid grid-cols-1 items-start gap-gutter lg:grid-cols-12">
              {/* LEFT SIDEBAR FILTERS */}
              <aside className="sticky top-32 hidden flex-col gap-space-lg rounded-xl bg-surface-container-lowest p-space-lg shadow-sm lg:col-span-3 lg:flex">
                <div className="flex items-center justify-between">
                  <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                    Refine Vault
                  </span>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary"
                  >
                    Reset
                  </button>
                </div>

                <ListingFilters hideHeader query={query} facets={facets} onChange={(patch) => patchQuery(patch)} />
              </aside>

              {/* RIGHT PRODUCT GRID */}
              <div
                ref={listingRef}
                data-testid="product-listing"
                aria-busy={pagination.isLoading || pagination.isLoadingMore}
                className="flex scroll-mt-28 flex-col gap-space-xl lg:col-span-9"
              >
                {pagination.isLoading ? (
                  <PaginationSkeletonGrid count={pagination.pageSize} className={gridCols} />
                ) : null}
                {!pagination.isLoading && pagination.total === 0 ? (
                  <EmptyState
                    title="No pieces match"
                    description="Try clearing filters or choosing another discipline."
                  />
                ) : null}
                {!pagination.isLoading && row1.length > 0 ? (
                  <div className={gridCols}>
                    {row1.map((product) => (
                      <CatalogyProductCard
                        key={product.id}
                        product={product}
                        onQuickView={setQuickView}
                        onSelect={onSelectProduct}
                      />
                    ))}
                  </div>
                ) : null}

                {/* AI RECOMMENDATION INSERT */}
                <div className="relative overflow-hidden rounded-xl bg-surface-container-low p-space-lg shadow-sm">
                  <div className="mb-space-md flex flex-col justify-between gap-space-sm md:flex-row md:items-center">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-[22px] w-[22px] text-primary" strokeWidth={1.6} />
                      <div>
                        <span className="font-label-sm text-label-sm font-bold uppercase tracking-wider text-primary">
                          {data.aiEnsemble.eyebrow}
                        </span>
                        <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                          {data.aiEnsemble.title}
                        </h3>
                      </div>
                    </div>
                    <span className="font-body-md text-body-md text-on-surface-variant italic">
                      Explore a discipline, or ask the concierge for pairings.
                    </span>
                  </div>
                  {categoryCounts.length > 0 ? (
                    <div className="grid grid-cols-1 gap-space-md md:grid-cols-3">
                      {categoryCounts.slice(0, 3).map((item) => (
                        <Link
                          key={item.value}
                          href={`/categories/${item.value}`}
                          className="flex items-center gap-space-sm rounded-lg bg-surface-container-lowest p-space-sm shadow-sm transition-shadow hover:shadow-md"
                        >
                          <div className="flex min-w-0 flex-1 flex-col">
                            <span className="font-label-sm text-label-sm font-semibold text-primary">
                              {item.count} {item.count === 1 ? "product" : "products"}
                            </span>
                            <span className="truncate font-body-md text-body-md font-semibold text-on-surface">
                              {item.label}
                            </span>
                          </div>
                          <ArrowRight className="h-4 w-4 text-on-surface-variant" strokeWidth={1.6} aria-hidden />
                        </Link>
                      ))}
                    </div>
                  ) : null}
                  <div className="mt-space-md flex flex-col items-center justify-between gap-space-sm border-t border-surface-container-highest pt-space-sm sm:flex-row">
                    <span className="font-body-md text-body-md text-on-surface-variant">
                      Recommendations come from the live catalog — no invented bundles or prices.
                    </span>
                    <Link
                      href="/ai"
                      className="flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 font-label-md text-label-md font-semibold text-on-primary shadow-sm transition-all hover:bg-primary-container"
                    >
                      <Sparkles className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden />
                      <span>Ask the Concierge</span>
                    </Link>
                  </div>
                </div>

                {!pagination.isLoading && row2.length > 0 ? (
                  <div className={gridCols}>
                    {row2.map((product) => (
                      <CatalogyProductCard
                        key={product.id}
                        product={product}
                        onQuickView={setQuickView}
                        onSelect={onSelectProduct}
                      />
                    ))}
                  </div>
                ) : null}

                {/* EDITORIAL COLLECTION BREAK */}
                <div className="relative my-space-sm overflow-hidden rounded-2xl shadow-md">
                  <div className="relative h-80 w-full md:h-96">
                    <Image
                      src={data.editorialBreak.imageUrl}
                      alt={data.editorialBreak.imageAlt}
                      fill
                      className="object-cover"
                      sizes="(max-width: 1440px) 100vw, 1080px"
                    />
                    <div className="absolute inset-0 flex items-center bg-gradient-to-r from-inverse-surface/90 via-inverse-surface/50 to-transparent">
                      <div className="flex max-w-xl flex-col space-y-space-md p-space-lg text-surface-container-lowest md:p-space-xl">
                        <span className="font-label-sm text-label-sm uppercase tracking-widest text-primary-fixed">
                          {data.editorialBreak.eyebrow}
                        </span>
                        <h2 className="font-headline-xl text-headline-xl leading-tight font-semibold md:text-headline-2xl">
                          {data.editorialBreak.title}
                        </h2>
                        <p className="font-body-lg text-body-lg text-inverse-on-surface/90">
                          {data.editorialBreak.description}
                        </p>
                        <div>
                          <Link
                            href="/journal"
                            className="inline-block rounded-full bg-surface-container-lowest px-6 py-3 font-label-lg text-label-lg font-semibold text-on-surface shadow-md transition-all hover:bg-primary-fixed hover:text-primary"
                          >
                            {data.editorialBreak.ctaLabel}
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {!pagination.isLoading && row3.length > 0 ? (
                  <div className={gridCols}>
                    {row3.map((product) => (
                      <CatalogyProductCard
                        key={product.id}
                        product={product}
                        onQuickView={setQuickView}
                        onSelect={onSelectProduct}
                      />
                    ))}
                  </div>
                ) : null}

                {pagination.isLoadingMore ? (
                  <PaginationSkeletonGrid
                    count={getNextPageCount(pagination.highestLoadedPage, pagination.pageSize, pagination.total)}
                    className={gridCols}
                  />
                ) : null}

                <HybridPagination pagination={pagination} copy={paginationCopy.products} className="pt-space-lg" />
              </div>
            </div>
          </section>

          {/* TRUST REASSURANCE STRIP */}
          <section className="mx-auto mt-space-xl mb-space-lg w-full max-w-[1440px] px-margin-sm py-space-lg md:px-margin">
            <div className="grid grid-cols-1 gap-space-md rounded-xl bg-surface-container-low p-space-lg shadow-sm md:grid-cols-4">
              {catalogAssurancePoints.map((point, index) => {
                const Icon = trustIcons[index] ?? CheckCircle2;
                const iconWrap =
                  index === 1
                    ? "bg-secondary-fixed text-secondary"
                    : index === 3
                      ? "bg-surface-container-highest text-on-surface"
                      : "bg-primary-fixed text-primary";
                return (
                  <div key={point.title} className="flex items-center gap-space-sm">
                    <div
                      className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${iconWrap}`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.6} />
                    </div>
                    <div>
                      <span className="block font-label-lg text-label-lg font-bold text-on-surface">
                        {point.title}
                      </span>
                      <span className="font-body-md text-body-md text-on-surface-variant">
                        {point.href ? (
                          <Link href={point.href} className="underline-offset-4 hover:text-primary hover:underline">
                            {point.description}
                          </Link>
                        ) : (
                          point.description
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      <CatalogyQuickView
        product={quickView}
        open={Boolean(quickView)}
        onClose={() => setQuickView(null)}
      />

      <FilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        query={query}
        facets={facets}
        onChange={(patch) => patchQuery(patch)}
      />
    </>
  );
}
