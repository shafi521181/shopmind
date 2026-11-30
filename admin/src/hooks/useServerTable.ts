import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";

export type ServerTableQuery = {
  page: number;
  per_page: number;
  search: string;
  sort: string;
  direction: "asc" | "desc";
  filters: Record<string, string>;
};

type FetcherResult<T> = { rows: T[]; meta: ServerMeta };

type UseServerTableOptions<T> = {
  /** Unique key prefix for URL query params (e.g. products). Empty = no URL sync. */
  urlKey?: string;
  defaultPerPage?: number;
  defaultSort?: string;
  defaultDirection?: "asc" | "desc";
  defaultFilters?: Record<string, string>;
  fetchPage: (query: ServerTableQuery, signal: AbortSignal) => Promise<FetcherResult<T> | unknown>;
  enabled?: boolean;
};

const PAGE_SIZES = [10, 25, 50, 100] as const;

export function useServerTable<T>({
  urlKey,
  defaultPerPage = 25,
  defaultSort = "updated_at",
  defaultDirection = "desc",
  defaultFilters = {},
  fetchPage,
  enabled = true,
}: UseServerTableOptions<T>) {
  const [searchParams, setSearchParams] = useSearchParams();
  const p = (name: string, fallback: string) =>
    urlKey ? (searchParams.get(`${urlKey}_${name}`) ?? fallback) : fallback;

  const [page, setPage] = useState(() => Math.max(1, Number(p("page", "1")) || 1));
  const [perPage, setPerPage] = useState(() => {
    const n = Number(p("per_page", String(defaultPerPage)));
    return PAGE_SIZES.includes(n as (typeof PAGE_SIZES)[number]) ? n : defaultPerPage;
  });
  const [search, setSearch] = useState(() => p("q", ""));
  const [sort, setSort] = useState(() => p("sort", defaultSort));
  const [direction, setDirection] = useState<"asc" | "desc">(
    () => (p("dir", defaultDirection) === "asc" ? "asc" : "desc"),
  );
  const [filters, setFilters] = useState<Record<string, string>>(() => {
    const next = { ...defaultFilters };
    if (urlKey) {
      for (const key of Object.keys(defaultFilters)) {
        const v = searchParams.get(`${urlKey}_${key}`);
        if (v != null) next[key] = v;
      }
    }
    return next;
  });

  const debouncedSearch = useDebouncedValue(search, 320);
  const [rows, setRows] = useState<T[]>([]);
  const [meta, setMeta] = useState<ServerMeta>({
    current_page: 1,
    last_page: 1,
    per_page: defaultPerPage,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestId = useRef(0);

  const query: ServerTableQuery = {
    page,
    per_page: perPage,
    search: debouncedSearch,
    sort,
    direction,
    filters,
  };

  useEffect(() => {
    if (!urlKey) return;
    const next = new URLSearchParams(searchParams);
    const set = (k: string, v: string) => {
      const key = `${urlKey}_${k}`;
      if (!v || v === "all" || (k === "page" && v === "1") || (k === "per_page" && v === String(defaultPerPage))) {
        next.delete(key);
      } else {
        next.set(key, v);
      }
    };
    set("page", String(page));
    set("per_page", String(perPage));
    set("q", debouncedSearch);
    set("sort", sort);
    set("dir", direction);
    for (const [k, v] of Object.entries(filters)) {
      set(k, v);
    }
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlKey, page, perPage, debouncedSearch, sort, direction, filters]);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const id = ++requestId.current;

    void Promise.resolve()
      .then(async () => {
        if (controller.signal.aborted || id !== requestId.current) return;
        setLoading(true);
        setError(null);
        const result = await fetchPage(query, controller.signal);
        if (id !== requestId.current) return;
        if (result && typeof result === "object" && "rows" in result && "meta" in result) {
          const typed = result as FetcherResult<T>;
          setRows(typed.rows);
          setMeta(typed.meta);
        } else {
          const parsed = unwrapPaginator<T>(result);
          setRows(parsed.rows);
          setMeta(parsed.meta);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof Error && err.name === "AbortError") return;
        if (id !== requestId.current) return;
        const message = err instanceof Error ? err.message : "Request failed";
        setError(message);
        setRows([]);
      })
      .finally(() => {
        if (id === requestId.current) setLoading(false);
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, page, perPage, debouncedSearch, sort, direction, filters, reloadToken]);

  const setFilter = useCallback((key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({ ...defaultFilters });
    setSearch("");
    setPage(1);
  }, [defaultFilters]);

  const toggleSort = useCallback((column: string) => {
    setSort((prev) => {
      if (prev === column) {
        setDirection((d) => (d === "asc" ? "desc" : "asc"));
        return prev;
      }
      setDirection("asc");
      return column;
    });
    setPage(1);
  }, []);

  const changePerPage = useCallback((size: number) => {
    setPerPage(PAGE_SIZES.includes(size as (typeof PAGE_SIZES)[number]) ? size : defaultPerPage);
    setPage(1);
  }, [defaultPerPage]);

  const changeSearch = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const reload = useCallback(() => setReloadToken((n) => n + 1), []);

  return {
    rows,
    meta,
    loading,
    error,
    page,
    perPage,
    search,
    sort,
    direction,
    filters,
    pageSizes: PAGE_SIZES,
    setPage,
    setPerPage: changePerPage,
    setSearch: changeSearch,
    setFilter,
    clearFilters,
    toggleSort,
    reload,
  };
}

export function buildListQuery(query: ServerTableQuery, extra: Record<string, string | number | undefined> = {}): string {
  const params = new URLSearchParams();
  params.set("page", String(query.page));
  params.set("per_page", String(query.per_page));
  if (query.search.trim()) params.set("q", query.search.trim());
  if (query.sort) params.set("sort", query.sort);
  if (query.direction) params.set("dir", query.direction);
  for (const [k, v] of Object.entries(query.filters)) {
    if (v && v !== "all") params.set(k, v);
  }
  for (const [k, v] of Object.entries(extra)) {
    if (v !== undefined && v !== "" && v !== "all") params.set(k, String(v));
  }
  return params.toString();
}
