"use client";

import { useCallback, useMemo, useRef } from "react";
import { useHybridPagination } from "@/hooks/useHybridPagination";
import { useListingUrl } from "@/hooks/useListingUrl";
import { searchProducts, toProductPageResult } from "@/services/catalog";
import type { ListingQuery, PaginatedProductResponse, Product } from "@/types/catalog";

const productId = (product: Product) => product.id;

/**
 * URL-driven filters/sort (server navigation, resets to page 1) plus hybrid pagination
 * (client page fetches with the same filters). `defaults` must be referentially stable.
 */
export function useProductListing(
  initial: PaginatedProductResponse,
  defaults?: Partial<ListingQuery>,
  options?: { allowFixtures?: boolean },
) {
  const { query, patchQuery } = useListingUrl(defaults);
  const listingRef = useRef<HTMLDivElement>(null);
  const initialPage = useMemo(() => toProductPageResult(initial), [initial]);
  const allowFixtures = options?.allowFixtures;

  const fetchPage = useCallback(
    async (page: number, signal: AbortSignal) =>
      toProductPageResult(
        await searchProducts({ ...query, page }, { signal, allowFixtures }),
      ),
    [allowFixtures, query],
  );

  const pagination = useHybridPagination({
    initial: initialPage,
    fetchPage,
    getId: productId,
    scrollTargetRef: listingRef,
  });

  return { query, patchQuery, pagination, listingRef, facets: initial.facets, source: initial.source };
}
