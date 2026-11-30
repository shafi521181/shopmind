"use client";

import { useMemo, useState } from "react";
import type {
  Brand,
  Category,
  ListingContext,
  PaginatedProductResponse,
} from "@/types/catalog";
import {
  HybridPagination,
  PaginationSkeletonGrid,
  paginationCopy,
} from "@/components/pagination";
import { getNextPageCount } from "@/lib/pagination-utils";
import { useProductListing } from "../hooks/useProductListing";
import { ProductListingLayout } from "./ProductListingLayout";
import { ProductGrid } from "./ProductGrid";
import { ListingFilters } from "./ListingFilters";
import { FilterDrawer } from "./FilterDrawer";
import { ActiveFilterChips } from "./ActiveFilterChips";
import { ListingSortSelect } from "./ListingSortSelect";
import { ListingSearchField } from "./ListingSearchField";
import { AiListingSuggestions } from "./AiListingSuggestions";
import { Button } from "@/components/ui/Button";
import {
  ShopAiDiscoveryBar,
  ShopCategoryPillars,
  ShopEditorialBreak,
  ShopEditorialHero,
  ShopTrustStrip,
} from "@/features/shop/components";
import { SlidersHorizontal } from "@/components/icons";

export function ProductListingView({
  context,
  initial,
  brands,
  categories = [],
  aiPrompts,
}: {
  context: ListingContext;
  initial: PaginatedProductResponse;
  brands: Brand[];
  categories?: Category[];
  aiPrompts: { label: string; href: string }[];
}) {
  const defaults = useMemo(() => {
    if (context.kind === "category") return { category: context.category.slug };
    if (context.kind === "brand") return { brand: [context.brand.slug] };
    return {};
  }, [context]);

  const { query, patchQuery, pagination, listingRef } = useProductListing(initial, defaults);
  const [filterOpen, setFilterOpen] = useState(false);
  const isShop = context.kind === "shop";

  const result = initial;
  const title =
    context.kind === "shop"
      ? "Shop"
      : context.kind === "category"
        ? context.category.title
        : context.brand.name;

  const description =
    context.kind === "shop"
      ? "Browse the full catalog with filters, sort, and search."
      : context.kind === "category"
        ? context.category.description
        : context.brand.description;

  const breadcrumbs =
    context.kind === "shop"
      ? [
          { label: "Home", href: "/" },
          { label: "Shop" },
        ]
      : context.kind === "category"
        ? [
            { label: "Home", href: "/" },
            { label: "Categories", href: "/categories" },
            { label: context.category.title },
          ]
        : [
            { label: "Home", href: "/" },
            { label: "Brands", href: "/brands" },
            { label: context.brand.name },
          ];

  const activeFilterCount =
    (query.brand?.length ?? 0) +
    (query.availability?.length ?? 0) +
    (query.minPrice != null || query.maxPrice != null ? 1 : 0) +
    Object.values(query.attributes ?? {}).reduce((n, v) => n + v.length, 0);

  const from = pagination.total === 0 ? 0 : (pagination.startPage - 1) * pagination.pageSize + 1;
  const to = pagination.total === 0 ? 0 : from + pagination.items.length - 1;

  return (
    <>
      <ProductListingLayout
        variant={isShop ? "atelier" : "compact"}
        breadcrumbs={breadcrumbs}
        title={title}
        description={description}
        hideBreadcrumbs={isShop}
        hideDefaultHeader={isShop}
        fixtureBanner={result.source === "fixture"}
        hero={
          isShop ? <ShopEditorialHero totalItems={result.total} /> : undefined
        }
        pillars={
          isShop ? (
            <ShopCategoryPillars
              categories={categories}
              totalCount={result.total}
            />
          ) : undefined
        }
        ai={
          isShop ? (
            <ShopAiDiscoveryBar prompts={aiPrompts} />
          ) : (
            <AiListingSuggestions prompts={aiPrompts} />
          )
        }
        trust={isShop ? <ShopTrustStrip /> : undefined}
        afterGrid={isShop ? <div className="mt-8"><ShopEditorialBreak /></div> : undefined}
        mobileFiltersControl={
          <Button
            type="button"
            variant="outline"
            className="lg:hidden"
            onClick={() => setFilterOpen(true)}
          >
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-4 w-4 text-primary" strokeWidth={1.6} aria-hidden />
              Filters
              {activeFilterCount > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              ) : null}
            </span>
          </Button>
        }
        toolbar={
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {isShop ? (
              <p className="text-[length:var(--text-body-md)] text-muted" aria-live="polite">
                Showing{" "}
                <strong className="text-charcoal">
                  {from}–{to}
                </strong>{" "}
                of {pagination.total} pieces
              </p>
            ) : (
              <ListingSearchField
                value={query.q}
                onSubmit={(q) => patchQuery({ q: q || undefined })}
              />
            )}
            <div className="flex flex-wrap items-center gap-3">
              {!isShop ? (
                <p className="text-[length:var(--text-label-md)] text-muted" aria-live="polite">
                  {pagination.total} result{pagination.total === 1 ? "" : "s"}
                </p>
              ) : null}
              <ListingSortSelect
                value={query.sort}
                onChange={(sort) => patchQuery({ sort })}
              />
            </div>
          </div>
        }
        chips={
          <ActiveFilterChips
            query={query}
            facets={result.facets}
            onClearAll={() =>
              patchQuery({
                q: undefined,
                brand: context.kind === "brand" ? query.brand : [],
                availability: [],
                minPrice: undefined,
                maxPrice: undefined,
                attributes: undefined,
              })
            }
            onRemove={(patch) => patchQuery(patch)}
          />
        }
        filters={
          <ListingFilters
            query={query}
            facets={result.facets}
            onChange={(patch) => patchQuery(patch)}
          />
        }
        footer={<HybridPagination pagination={pagination} copy={paginationCopy.products} />}
      >
        <div ref={listingRef} data-testid="product-listing" className="scroll-mt-28" aria-busy={pagination.isLoading || pagination.isLoadingMore}>
          <ProductGrid
            products={pagination.items}
            brands={brands}
            loading={pagination.isLoading}
            appearance={isShop ? "atelier" : "default"}
            columns={isShop ? "dense" : "default"}
          />
          {pagination.isLoadingMore ? (
            <PaginationSkeletonGrid
              count={getNextPageCount(pagination.highestLoadedPage, pagination.pageSize, pagination.total)}
              className={`mt-4 ${isShop ? "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" : "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"}`}
            />
          ) : null}
        </div>
      </ProductListingLayout>

      <FilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        query={query}
        facets={result.facets}
        onChange={(patch) => patchQuery(patch)}
      />
    </>
  );
}
