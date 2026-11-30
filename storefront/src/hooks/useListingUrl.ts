"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  listingHref,
  parseListingQuery,
  withListingPatch,
} from "@/lib/listing-query";
import type { ListingQuery } from "@/types/catalog";

export function useListingUrl(defaults?: Partial<ListingQuery>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const query = useMemo(() => {
    const params: Record<string, string | string[] | undefined> = {};
    searchParams.forEach((value, key) => {
      const existing = params[key];
      if (existing == null) params[key] = value;
      else if (Array.isArray(existing)) existing.push(value);
      else params[key] = [existing, value];
    });
    return parseListingQuery(params, defaults);
  }, [searchParams, defaults]);

  const pushQuery = useCallback(
    (next: ListingQuery) => {
      const omitCategory = Boolean(defaults?.category);
      const omitBrandSingle = defaults?.brand?.[0];
      router.push(
        listingHref(pathname, next, {
          omitCategory,
          omitBrandSingle,
        }),
        { scroll: false },
      );
    },
    [defaults?.brand, defaults?.category, pathname, router],
  );

  const patchQuery = useCallback(
    (patch: Partial<ListingQuery> & { resetPage?: boolean }) => {
      pushQuery(withListingPatch(query, patch));
    },
    [pushQuery, query],
  );

  return { query, pushQuery, patchQuery, pathname };
}
