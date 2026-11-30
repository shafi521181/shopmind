"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { categoryElectronicsFixture as data } from "@/data/fixtures/category-electronics";
import { catalogAssurancePoints } from "@/features/catalog/lib/catalog-assurance";
import type { Brand, Category, ListingSort, PaginatedProductResponse } from "@/types/catalog";
import {
  HybridPagination,
  PaginationSkeletonGrid,
  paginationCopy,
} from "@/components/pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { getNextPageCount } from "@/lib/pagination-utils";
import { useProductListing } from "@/features/catalog/hooks/useProductListing";
import { buildCatalogLookups, productToElectronicsCard } from "@/features/catalog/lib/design-card-mappers";
import { ActiveFilterChips } from "@/features/catalog/components/ActiveFilterChips";
import { FilterDrawer } from "@/features/catalog/components/FilterDrawer";
import { ListingFilters } from "@/features/catalog/components/ListingFilters";
import { CategoryElectronicsProductCard } from "./CategoryElectronicsProductCard";

const SORT_OPTIONS: { value: ListingSort; label: string }[] = [
  { value: "relevance", label: "Curated Recommended" },
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

function Ms({ name, className = "" }: { name: string; className?: string }) {
  // Ligature glyphs are decorative; keep them out of accessible names.
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden data-ms={name} />
  );
}

const trustIcons = ["verified_user", "electric_bolt", "security", "support_agent"] as const;

export function CategoryElectronicsView({
  initial,
  categorySlug,
  brands,
  categories,
}: {
  initial: PaginatedProductResponse;
  /** Omitted on `/categories`: full catalog + top-level category directory. */
  categorySlug?: string;
  brands: Brand[];
  categories: Category[];
}) {
  const defaults = useMemo(() => (categorySlug ? { category: categorySlug } : {}), [categorySlug]);
  const { query, patchQuery, pagination, listingRef, facets } = useProductListing(initial, defaults);
  const router = useRouter();
  const [aiQuery, setAiQuery] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [density, setDensity] = useState<"3" | "4">("4");

  const lookups = useMemo(() => buildCatalogLookups(brands, categories), [brands, categories]);
  const products = useMemo(
    () => pagination.items.map((p) => productToElectronicsCard(p, lookups)),
    [pagination.items, lookups],
  );
  const productsRow1 = products.slice(0, 8);
  const productsRow2 = products.slice(8);
  const category = categorySlug ? categories.find((c) => c.slug === categorySlug) : undefined;
  const categoryTitle = category?.title ?? "All Categories";
  const listingTitle = category ? `Explore All ${category.title}` : "Explore All Products";

  const facetOptions = (key: string) => facets.find((f) => f.key === key)?.options ?? [];
  const availableCount = query.availability?.length
    ? null
    : facetOptions("availability")
        .filter((o) => o.value === "in_stock" || o.value === "low_stock")
        .reduce((sum, o) => sum + (o.count ?? 0), 0);
  const brandOptions = facetOptions("brand").filter((o) => (o.count ?? 0) > 0);
  const brandCount = brandOptions.length;
  const heroStats = [
    { label: "Products", value: String(pagination.total) },
    { label: "Available Now", value: availableCount == null ? "—" : String(availableCount) },
    { label: "Brands", value: String(brandCount) },
  ];
  const categoryCounts = new Map(facetOptions("category").map((o) => [o.value, o.count ?? 0]));
  const subcategories = category
    ? categories.filter((c) => c.parentId === category.id)
    : categories.filter((c) => !c.parentId);

  const rangeStart = pagination.total === 0 ? 0 : (pagination.startPage - 1) * pagination.pageSize + 1;
  const rangeEnd = pagination.total === 0 ? 0 : rangeStart + pagination.items.length - 1;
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

  const gridCols =
    density === "3"
      ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-gutter"
      : "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter";

  return (
    <main className="min-h-screen w-full bg-surface">
      <div className="flex w-full flex-col">
        {/* 1. BREADCRUMB */}
        <section className="mx-auto w-full max-w-[1440px] px-margin pt-6 pb-4">
          <nav className="flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant">
            <Link href="/" className="transition-colors hover:text-on-surface">
              Home
            </Link>
            <span className="opacity-40">/</span>
            <Link href="/shop" className="transition-colors hover:text-on-surface">
              Shop
            </Link>
            <span className="opacity-40">/</span>
            <span className="font-semibold text-on-surface">{categoryTitle}</span>
          </nav>
        </section>

        {/* 2. HERO */}
        <section className="mx-auto w-full max-w-[1440px] px-margin pb-space-xl">
          <div className="grid grid-cols-1 items-center gap-gutter rounded-xl bg-surface-container-low p-space-lg lg:grid-cols-12 lg:p-space-xl">
            <div className="flex flex-col justify-center space-y-space-md pr-0 lg:col-span-5 lg:pr-space-md">
              <div className="inline-flex items-center gap-2 self-start rounded-full bg-surface-container-highest px-3 py-1 font-label-sm text-label-sm uppercase tracking-wider text-on-surface">
                <span className="h-1.5 w-1.5 rounded-full bg-primary-container" />
                <span>
                  {category ? `The ${categoryTitle} Edit` : "The Full Catalog"} • {pagination.total} {pagination.total === 1 ? "Product" : "Products"}
                </span>
              </div>
              <h1 className="font-headline-2xl text-headline-2xl tracking-tight text-on-surface">
                {categoryTitle}
              </h1>
              <p className="max-w-xl font-body-lg text-body-lg text-on-surface-variant">
                {category
                  ? (category.description ?? `Explore every ${categoryTitle} product in the ShopMind AI catalog.`)
                  : "Browse every category in the store, with live prices and stock status."}
              </p>
              <div className="flex flex-wrap items-center gap-space-sm pt-2">
                <a
                  href="#category-catalog"
                  className="rounded-full bg-inverse-surface px-space-lg py-3 font-label-lg text-label-lg text-inverse-on-surface transition-opacity hover:opacity-90"
                >
                  Explore {categoryTitle}
                </a>
                <button
                  type="button"
                  onClick={() => patchQuery({ sort: "newest" })}
                  className="rounded-full bg-surface-container-lowest px-space-lg py-3 font-label-lg text-label-lg text-on-surface shadow-sm transition-colors hover:bg-surface-container"
                >
                  {data.hero.secondaryCta}
                </button>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-space-sm rounded-lg bg-surface-container-lowest/60 p-3 pt-6">
                {heroStats.map((stat) => (
                  <div key={stat.label} className="flex flex-col">
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                      {stat.label}
                    </span>
                    <span className="font-label-lg text-label-lg font-semibold text-on-surface">
                      {stat.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:col-span-7">
              <div className="relative h-[460px] w-full overflow-hidden rounded-xl shadow-md">
                {category?.imageUrl ? (
                  <Image
                    src={category.imageUrl}
                    alt={category.title}
                    fill
                    priority
                    className="object-cover transition-transform duration-700 hover:scale-105"
                    sizes="(max-width: 1024px) 100vw, 58vw"
                  />
                ) : (
                  <div
                    aria-hidden
                    className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary-fixed/60 via-surface-container-low to-surface-container-high"
                  >
                    <Ms name="category" className="text-[120px] text-primary-container/40" />
                  </div>
                )}
                <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-surface-container-lowest/90 px-3 py-1.5 backdrop-blur-md">
                  <Ms name="verified" className="text-[16px] text-primary-container" />
                  <span className="font-label-sm text-label-sm text-on-surface">
                    Prices &amp; stock from the live catalog
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. SUBCATEGORIES (real child categories only) */}
        {subcategories.length > 0 ? (
          <section className="mx-auto w-full max-w-[1440px] px-margin pb-space-xl">
            <div className="mb-space-md flex items-end justify-between">
              <div>
                <p className="mb-1 font-label-sm text-label-sm font-semibold uppercase tracking-widest text-primary">
                  Explore by Interest
                </p>
                <h2 className="font-headline-lg text-headline-lg text-on-surface">
                  {category ? `Find Your Kind of ${categoryTitle}.` : "Shop by Category."}
                </h2>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-4 lg:grid-cols-8">
              {subcategories.map((sub) => {
                const count = categoryCounts.get(sub.slug);
                return (
                  <Link
                    key={sub.id}
                    href={`/categories/${sub.slug}`}
                    className="group flex flex-col rounded-xl bg-surface-container-lowest p-2.5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="relative mb-2 aspect-square w-full overflow-hidden rounded-lg bg-surface-container">
                      {sub.imageUrl ? (
                        <Image
                          src={sub.imageUrl}
                          alt=""
                          fill
                          className="object-cover transition-transform group-hover:scale-105"
                          sizes="120px"
                        />
                      ) : null}
                    </div>
                    <span className="truncate font-label-md text-label-md font-semibold text-on-surface transition-colors group-hover:text-primary">
                      {sub.title}
                    </span>
                    {count != null ? (
                      <span className="font-label-sm text-label-sm text-on-surface-variant">
                        {count} {count === 1 ? "product" : "products"}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* 5. AI BAR */}
        <section className="mx-auto w-full max-w-[1440px] px-margin pb-space-xl">
          <div className="relative overflow-hidden rounded-xl bg-surface-container-low p-space-lg shadow-sm lg:p-space-xl">
            <div className="pointer-events-none absolute -top-20 -right-20 h-80 w-80 rounded-full bg-primary-container/10 blur-3xl" />
            <div className="mx-auto mb-space-md max-w-3xl space-y-2 text-center">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1 font-label-sm text-label-sm uppercase tracking-wider text-on-primary-fixed">
                <Ms name="auto_awesome" className="text-[14px]" />
                <span>{data.aiBar.eyebrow}</span>
              </div>
              <h2 className="font-headline-xl text-headline-xl text-on-surface">{data.aiBar.title}</h2>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Search by product name or keyword — results, prices, and stock come from the live catalog.
              </p>
            </div>
            <div className="mx-auto max-w-2xl">
              <form
                role="search"
                className="flex items-center rounded-full bg-surface-container-lowest p-2 shadow-md"
                onSubmit={(e) => {
                  e.preventDefault();
                  const q = aiQuery.trim();
                  if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
                }}
              >
                <Ms name="arrow_back_ios_new" className="text-primary-container ml-3 text-[22px]" />
                <input
                  className="flex-1 border-0 bg-transparent px-space-sm font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none"
                  placeholder={`Search ${categoryTitle}…`}
                  aria-label="Ask ShopMind AI"
                  type="text"
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                />
                <button
                  type="submit"
                  className="ml-1 flex items-center gap-1.5 rounded-full bg-primary-container px-space-lg py-2.5 font-label-md text-label-md font-semibold text-on-primary transition-opacity hover:opacity-95"
                >
                  Ask ShopMind AI
                </button>
              </form>
              {brandOptions.length > 0 ? (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {brandOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={query.brand?.includes(option.value) ?? false}
                      onClick={() => {
                        patchQuery({ brand: [option.value] });
                        document.getElementById("category-catalog")?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="rounded-full bg-surface-container-lowest px-3 py-1.5 font-label-sm text-label-sm text-on-surface shadow-sm transition-colors hover:bg-primary-fixed"
                    >
                      {option.label} ({option.count})
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </section>

        {/* 6. TOOLBAR */}
        <section className="mx-auto w-full max-w-[1440px] px-margin pb-space-md">
          <div className="flex flex-col justify-between gap-space-sm pb-space-sm md:flex-row md:items-end">
            <div>
              <h2 className="font-headline-lg text-headline-lg text-on-surface">{listingTitle}</h2>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Live prices and stock status for every {category ? `${categoryTitle.toLowerCase()} ` : ""}product in the catalog.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-2 font-label-md text-label-md text-on-surface-variant" aria-live="polite">
                Showing {rangeStart}–{rangeEnd} of {pagination.total} pieces
              </span>
              <button
                type="button"
                onClick={() => setFilterOpen(true)}
                className="flex items-center gap-1 rounded-lg bg-surface-container-lowest px-3 py-2 font-label-md text-label-md text-on-surface shadow-sm lg:hidden"
              >
                <Ms name="tune" className="text-[16px]" />
                <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
              </button>
              <div className="relative flex items-center rounded-lg bg-surface-container-lowest shadow-sm">
                <label className="sr-only" htmlFor="category-sort">
                  Sort products
                </label>
                <select
                  id="category-sort"
                  value={SORT_OPTIONS.some((o) => o.value === query.sort) ? query.sort : "relevance"}
                  onChange={(e) => patchQuery({ sort: e.target.value as ListingSort })}
                  className="cursor-pointer appearance-none rounded-lg bg-transparent py-2 pr-8 pl-3 font-label-md text-label-md text-on-surface focus:ring-1 focus:ring-primary focus:outline-none"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      Sort: {option.label}
                    </option>
                  ))}
                </select>
                <Ms name="expand_more" className="pointer-events-none absolute right-2 text-[16px]" />
              </div>
              <div className="hidden items-center rounded-lg bg-surface-container-lowest p-1 shadow-sm sm:flex">
                <button
                  type="button"
                  aria-label="4 column layout"
                  onClick={() => setDensity("4")}
                  className={`rounded p-1 ${density === "4" ? "bg-surface-container text-on-surface" : "text-on-surface-variant hover:text-on-surface"}`}
                >
                  <Ms name="grid_view" className="text-[18px]" />
                </button>
                <button
                  type="button"
                  aria-label="3 column layout"
                  onClick={() => setDensity("3")}
                  className={`rounded p-1 ${density === "3" ? "bg-surface-container text-on-surface" : "text-on-surface-variant hover:text-on-surface"}`}
                >
                  <Ms name="view_column" className="text-[18px]" />
                </button>
              </div>
            </div>
          </div>
          <div className="pt-2">
            <ActiveFilterChips
              query={query}
              facets={facets}
              onClearAll={clearFilters}
              onRemove={(patch) => patchQuery(patch)}
            />
          </div>
        </section>

        {/* 7. SIDEBAR + GRID ROW 1 */}
        <section id="category-catalog" className="mx-auto w-full max-w-[1440px] scroll-mt-28 px-margin pb-space-xl">
          <div className="grid grid-cols-1 items-start gap-gutter lg:grid-cols-12">
            <aside className="hidden space-y-space-md rounded-xl bg-surface-container-lowest p-space-md shadow-sm lg:col-span-3 lg:block">
              <div className="flex items-center justify-between pb-2">
                <span className="font-label-lg text-label-lg font-bold uppercase tracking-wider text-on-surface">
                  Refine By
                </span>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="font-label-sm text-label-sm text-on-surface-variant hover:text-on-surface"
                >
                  Reset
                </button>
              </div>
              <ListingFilters hideHeader query={query} facets={facets} onChange={(patch) => patchQuery(patch)} />
            </aside>

            <div
              ref={listingRef}
              data-testid="product-listing"
              aria-busy={pagination.isLoading || pagination.isLoadingMore}
              className="scroll-mt-28 lg:col-span-9"
            >
              {pagination.isLoading ? (
                <PaginationSkeletonGrid count={8} className={gridCols} />
              ) : pagination.total === 0 ? (
                <EmptyState
                  title="No pieces match"
                  description="Try clearing filters or adjusting the price range."
                />
              ) : (
                <div className={gridCols}>
                  {productsRow1.map((product) => (
                    <CategoryElectronicsProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 9. EDITORIAL */}
        <section className="mx-auto w-full max-w-[1440px] px-margin pb-space-xl">
          <div className="relative flex min-h-[460px] w-full items-center overflow-hidden rounded-2xl p-space-xl text-white shadow-xl">
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url('${data.editorial.imageUrl}')` }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-inverse-surface/95 via-inverse-surface/60 to-transparent" />
            <div className="relative z-10 max-w-xl space-y-space-md">
              <span className="inline-block rounded-full bg-white/20 px-3 py-1 font-label-sm text-label-sm uppercase tracking-wider text-white backdrop-blur-md">
                Keep Exploring
              </span>
              <h2 className="font-headline-2xl text-headline-2xl leading-tight text-white">
                Looking Beyond {categoryTitle}?
              </h2>
              <p className="font-body-lg text-body-lg text-tertiary-fixed">
                Browse every category, brand, and current offer in the store.
              </p>
              <div className="pt-2">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 rounded-full bg-surface-container-lowest px-space-lg py-3 font-label-lg text-label-lg font-semibold text-on-surface transition-colors hover:bg-surface-container"
                >
                  Shop All Products <Ms name="east" className="text-[18px]" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 10. PRODUCTS ROW 2 (page items 9+ and Load More appends) */}
        {!pagination.isLoading && (productsRow2.length > 0 || pagination.isLoadingMore) ? (
          <section className="mx-auto w-full max-w-[1440px] px-margin pb-space-xl">
            <div className="grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4">
              {productsRow2.map((product) => (
                <CategoryElectronicsProductCard key={product.id} product={product} />
              ))}
            </div>
            {pagination.isLoadingMore ? (
              <PaginationSkeletonGrid
                count={getNextPageCount(pagination.highestLoadedPage, pagination.pageSize, pagination.total)}
                className="mt-gutter grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4"
              />
            ) : null}
          </section>
        ) : null}

        {/* 11. PAGINATION */}
        <section className="mx-auto w-full max-w-[1440px] px-margin pb-space-xl empty:hidden">
          <HybridPagination pagination={pagination} copy={paginationCopy.products} className="pt-0" />
        </section>

        {/* 14. TRUST */}
        <section className="mx-auto w-full max-w-[1440px] px-margin pb-space-xl">
          <div className="grid grid-cols-1 gap-gutter rounded-xl bg-surface-container-lowest p-space-lg shadow-sm sm:grid-cols-2 lg:grid-cols-4">
            {catalogAssurancePoints.map((point, index) => {
              const iconName = trustIcons[index] ?? "verified_user";
              return (
                <div key={point.title} className="flex items-start gap-space-sm">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container text-primary-container">
                    <Ms name={iconName} className="text-[20px]" />
                  </div>
                  <div>
                    <h4 className="font-label-lg text-label-lg font-bold text-on-surface">
                      {point.title}
                    </h4>
                    <p className="mt-0.5 font-body-md text-body-md text-on-surface-variant">
                      {point.href ? (
                        <Link href={point.href} className="underline-offset-4 hover:text-primary hover:underline">
                          {point.description}
                        </Link>
                      ) : (
                        point.description
                      )}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <FilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        query={query}
        facets={facets}
        onChange={(patch) => patchQuery(patch)}
      />
    </main>
  );
}
