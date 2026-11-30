"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  buildPageHref,
  clampPage,
  mergeUniqueById,
  parsePageParam,
  type PageResult,
} from "@/lib/pagination-utils";

export type HybridPaginationMode = "replace" | "append";

export type HybridPaginationOptions<T> = {
  /** Server-rendered page for the current URL. A new object (filters, sort, server navigation) resets the state. */
  initial: PageResult<T>;
  fetchPage: (page: number, signal: AbortSignal) => Promise<PageResult<T>>;
  getId: (item: T) => string;
  pageParam?: string;
  /** Scrolled into view after numbered navigation. */
  scrollTargetRef?: RefObject<HTMLElement | null>;
};

type PaginationError = { mode: HybridPaginationMode; page: number; message: string };

type State<T> = {
  source: PageResult<T>;
  items: T[];
  startPage: number;
  highestLoadedPage: number;
  pageSize: number;
  total: number;
  totalPages: number;
  status: "idle" | "loading" | "loading-more";
  error: PaginationError | null;
};

function fromResult<T>(source: PageResult<T>, result: PageResult<T> = source): State<T> {
  return {
    source,
    items: result.items,
    startPage: result.page,
    highestLoadedPage: result.page,
    pageSize: result.pageSize,
    total: result.total,
    totalPages: result.totalPages,
    status: "idle",
    error: null,
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "Couldn’t load more results.";
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

/**
 * Hybrid number + Load More pagination over one server-paginated source.
 *
 * URL strategy: numbered navigation pushes `?page=N` (shallow, no server round trip) so Back/Forward
 * and deep links restore it; Load More appends in place and leaves the URL on the page the user
 * started from, so a reload or shared link shows that numbered page.
 */
export function useHybridPagination<T>({
  initial,
  fetchPage,
  getId,
  pageParam = "page",
  scrollTargetRef,
}: HybridPaginationOptions<T>) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlPage = parsePageParam(searchParams.get(pageParam));

  const [state, setState] = useState<State<T>>(() => fromResult(initial));
  if (state.source !== initial) setState(fromResult(initial));

  const fetchRef = useRef(fetchPage);
  const getIdRef = useRef(getId);
  const controllerRef = useRef<AbortController | null>(null);
  const generationRef = useRef(0);
  const syncedUrlPageRef = useRef(urlPage);

  useEffect(() => {
    fetchRef.current = fetchPage;
    getIdRef.current = getId;
  }, [fetchPage, getId]);

  const run = useCallback(
    async (page: number, mode: HybridPaginationMode, options: { pushHistory: boolean; scroll: boolean }) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      const generation = generationRef.current;
      setState((s) => ({ ...s, status: mode === "append" ? "loading-more" : "loading", error: null }));

      try {
        let result = await fetchRef.current(page, controller.signal);
        if (mode === "replace" && result.totalPages > 0 && page > result.totalPages) {
          result = await fetchRef.current(result.totalPages, controller.signal);
        }
        if (controller.signal.aborted || generation !== generationRef.current) return;

        setState((s) =>
          mode === "append"
            ? {
                ...s,
                items: mergeUniqueById(s.items, result.items, getIdRef.current),
                highestLoadedPage: Math.max(s.highestLoadedPage, result.page),
                pageSize: result.pageSize,
                total: result.total,
                totalPages: result.totalPages,
                status: "idle",
                error: null,
              }
            : fromResult(s.source, result),
        );

        if (mode === "replace" && options.pushHistory) {
          syncedUrlPageRef.current = result.page;
          window.history.pushState(null, "", buildPageHref(pathname, window.location.search, result.page, pageParam));
        }
        if (mode === "replace" && options.scroll) {
          scrollTargetRef?.current?.scrollIntoView?.({
            behavior: prefersReducedMotion() ? "auto" : "smooth",
            block: "start",
          });
        }
      } catch (error) {
        if (controller.signal.aborted || generation !== generationRef.current) return;
        setState((s) => ({ ...s, status: "idle", error: { mode, page, message: errorMessage(error) } }));
      } finally {
        if (controllerRef.current === controller) controllerRef.current = null;
      }
    },
    [pageParam, pathname, scrollTargetRef],
  );

  useEffect(() => {
    generationRef.current += 1;
    controllerRef.current?.abort();
    syncedUrlPageRef.current = parsePageParam(new URLSearchParams(window.location.search).get(pageParam));
  }, [initial, pageParam]);

  useEffect(() => {
    if (urlPage === syncedUrlPageRef.current) return;
    syncedUrlPageRef.current = urlPage;
    void run(urlPage, "replace", { pushHistory: false, scroll: true });
  }, [run, urlPage]);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const currentPage = state.highestLoadedPage;
  const busy = state.status !== "idle";

  const goToPage = useCallback(
    (page: number) => {
      const target = clampPage(page, state.totalPages);
      if (target === currentPage && target === state.startPage) return;
      void run(target, "replace", { pushHistory: true, scroll: true });
    },
    [currentPage, run, state.startPage, state.totalPages],
  );

  const loadMore = useCallback(() => {
    if (busy || state.highestLoadedPage >= state.totalPages) return;
    void run(state.highestLoadedPage + 1, "append", { pushHistory: false, scroll: false });
  }, [busy, run, state.highestLoadedPage, state.totalPages]);

  const retry = useCallback(() => {
    if (!state.error) return;
    void run(state.error.page, state.error.mode, {
      pushHistory: state.error.mode === "replace",
      scroll: state.error.mode === "replace",
    });
  }, [run, state.error]);

  const hrefForPage = useCallback(
    (page: number) => buildPageHref(pathname, searchParams.toString(), page, pageParam),
    [pageParam, pathname, searchParams],
  );

  return {
    items: state.items,
    currentPage,
    startPage: state.startPage,
    highestLoadedPage: state.highestLoadedPage,
    pageSize: state.pageSize,
    total: state.total,
    totalPages: state.totalPages,
    isLoading: state.status === "loading",
    isLoadingMore: state.status === "loading-more",
    error: state.error,
    hasMore: state.highestLoadedPage < state.totalPages,
    goToPage,
    loadMore,
    retry,
    hrefForPage,
  };
}

export type HybridPaginationState<T> = ReturnType<typeof useHybridPagination<T>>;
