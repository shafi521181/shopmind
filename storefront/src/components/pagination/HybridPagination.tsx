"use client";

import { cn } from "@/lib/cn";
import { getNextPageCount, shouldShowPagination } from "@/lib/pagination-utils";
import type { HybridPaginationState } from "@/hooks/useHybridPagination";
import { LoadMoreButton } from "./LoadMoreButton";
import { PaginationNumbers } from "./PaginationNumbers";
import { PaginationProgress } from "./PaginationProgress";

export type PaginationCopy = {
  /** "Showing 12 of 128 {noun}" */
  noun: string;
  loadMoreLabel: (nextCount: number) => string;
  navLabel?: string;
};

export const paginationCopy = {
  products: {
    noun: "curated pieces",
    loadMoreLabel: (n: number) => `Load Next ${n} ${n === 1 ? "Piece" : "Pieces"}`,
    navLabel: "Product pages",
  },
  searchResults: {
    noun: "matching products",
    loadMoreLabel: (n: number) => `Load Next ${n} ${n === 1 ? "Match" : "Matches"}`,
    navLabel: "Search result pages",
  },
  deals: {
    noun: "active deals",
    loadMoreLabel: (n: number) => `Load Next ${n} ${n === 1 ? "Deal" : "Deals"}`,
    navLabel: "Deal pages",
  },
  articles: { noun: "articles", loadMoreLabel: () => "Load More Articles", navLabel: "Article pages" },
  reviews: { noun: "reviews", loadMoreLabel: () => "Load More Reviews", navLabel: "Review pages" },
} satisfies Record<string, PaginationCopy>;

type PaginationView = Pick<
  HybridPaginationState<unknown>,
  | "currentPage"
  | "highestLoadedPage"
  | "pageSize"
  | "total"
  | "totalPages"
  | "hasMore"
  | "isLoadingMore"
  | "error"
  | "goToPage"
  | "loadMore"
  | "retry"
  | "hrefForPage"
> & { items: readonly unknown[] };

/** Count, progress, numbered pages and Load More. Hidden entirely when everything fits on one page. */
export function HybridPagination({
  pagination,
  copy,
  className,
}: {
  pagination: PaginationView;
  copy: PaginationCopy;
  className?: string;
}) {
  const { total, pageSize } = pagination;
  if (!shouldShowPagination(total, pageSize)) return null;
  const nextCount = getNextPageCount(pagination.highestLoadedPage, pageSize, total);

  return (
    <div className={cn("flex flex-col items-center justify-center gap-space-md pt-space-lg", className)}>
      <PaginationProgress displayed={pagination.items.length} total={total} noun={copy.noun} />
      <PaginationNumbers
        currentPage={pagination.currentPage}
        totalPages={pagination.totalPages}
        hrefForPage={pagination.hrefForPage}
        onSelect={pagination.goToPage}
        label={copy.navLabel}
      />
      {pagination.error ? (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-2 font-body-md text-body-md text-error">
          <span>{pagination.error.message}</span>
          <button
            type="button"
            onClick={pagination.retry}
            className="rounded-full bg-surface-container-lowest px-4 py-1.5 font-label-md text-label-md font-semibold text-on-surface shadow-sm hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Retry
          </button>
        </div>
      ) : null}
      {pagination.hasMore ? (
        <LoadMoreButton
          className="mt-2"
          label={copy.loadMoreLabel(nextCount)}
          loading={pagination.isLoadingMore}
          onClick={pagination.loadMore}
        />
      ) : null}
    </div>
  );
}
