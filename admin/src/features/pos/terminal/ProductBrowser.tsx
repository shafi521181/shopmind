import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { formatCount, formatMinor } from "@/lib/money";
import {
  getCatalogFilters,
  searchPosProducts,
  type PosCatalogFilters,
  type PosProductCard,
} from "@/services/pos";
import { apiErrorText, priceRange } from "./posUtils";

export type ProductBrowserHandle = { focusSearch: () => void };

type Props = {
  shiftId: number;
  disabled?: boolean;
  /** Exact SKU/barcode scan (Enter). Resolve true when the code was handled. */
  onScan: (code: string) => Promise<boolean>;
  onPick: (product: PosProductCard) => void;
  refreshKey?: number;
};

const PER_PAGE = 24;

export const ProductBrowser = forwardRef<ProductBrowserHandle, Props>(function ProductBrowser(
  { shiftId, disabled, onScan, onPick, refreshKey = 0 },
  ref,
) {
  const searchRef = useRef<HTMLInputElement>(null);
  const [term, setTerm] = useState("");
  const debounced = useDebouncedValue(term.trim(), 300);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [brandId, setBrandId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<PosCatalogFilters>({ categories: [], brands: [] });
  const [rows, setRows] = useState<PosProductCard[]>([]);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [retry, setRetry] = useState(0);

  useImperativeHandle(ref, () => ({
    focusSearch: () => {
      searchRef.current?.focus();
      searchRef.current?.select();
    },
  }));

  useEffect(() => {
    let active = true;
    void getCatalogFilters()
      .then((res) => {
        if (active) setFilters(res.data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve()
      .then(async () => {
        setLoading(true);
        setError(null);
        const res = await searchPosProducts(
          shiftId,
          { q: debounced || undefined, category_id: categoryId, brand_id: brandId, page, per_page: PER_PAGE },
          controller.signal,
        );
        if (controller.signal.aborted) return;
        setRows(res.data.data);
        setLastPage(res.data.last_page);
        setTotal(res.data.total);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(apiErrorText(err, "Could not load products"));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [shiftId, debounced, categoryId, brandId, page, refreshKey, retry]);

  const submitScan = async () => {
    const code = term.trim();
    if (!code || scanning || disabled) return;
    setScanning(true);
    try {
      const handled = await onScan(code);
      if (handled) setTerm("");
    } finally {
      setScanning(false);
      searchRef.current?.focus();
    }
  };

  return (
    <section className="surface-panel flex min-h-0 flex-col" aria-label="Product catalog">
      <div className="space-y-3 border-b border-[var(--color-border)] p-3">
        <div className="relative">
          <label htmlFor="pos-search" className="sr-only">
            Search products or scan barcode
          </label>
          <input
            id="pos-search"
            ref={searchRef}
            autoFocus
            autoComplete="off"
            value={term}
            disabled={disabled}
            onChange={(e) => {
              setTerm(e.target.value);
              setPage(1);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void submitScan();
              } else if (e.key === "Escape") {
                setTerm("");
              }
            }}
            placeholder="Search name, SKU, brand, category — or scan barcode and press Enter"
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white py-2.5 pl-10 pr-24 text-sm shadow-[var(--shadow-sm)] focus:border-[var(--color-primary)] focus:outline-none"
          />
          <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            ⌕
          </span>
          <span className="absolute right-2 top-1/2 -translate-y-1/2 rounded-[var(--radius-sm)] bg-[var(--color-surface-low)] px-2 py-0.5 text-[11px] font-semibold text-muted">
            {scanning ? "Scanning…" : "Enter = scan"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by category"
            className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-2.5 py-1.5 text-xs font-medium"
            value={categoryId ?? ""}
            onChange={(e) => {
              setCategoryId(Number(e.target.value) || null);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {filters.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.parent_id ? `— ${c.name}` : c.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by brand"
            className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-2.5 py-1.5 text-xs font-medium"
            value={brandId ?? ""}
            onChange={(e) => {
              setBrandId(Number(e.target.value) || null);
              setPage(1);
            }}
          >
            <option value="">All brands</option>
            {filters.brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          {categoryId || brandId || term ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setCategoryId(null);
                setBrandId(null);
                setTerm("");
                setPage(1);
              }}
            >
              Reset
            </Button>
          ) : null}
          <span className="ml-auto text-xs text-muted" aria-live="polite">
            {loading ? "Loading…" : `${formatCount(total)} product${total === 1 ? "" : "s"}`}
          </span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {error ? (
          <div role="alert" className="rounded-[var(--radius-md)] bg-[var(--color-danger-soft)] p-4 text-sm text-[var(--color-danger)]">
            {error}{" "}
            <button type="button" className="font-semibold underline" onClick={() => setRetry((n) => n + 1)}>
              Retry
            </button>
          </div>
        ) : loading && rows.length === 0 ? (
          <div className="flex justify-center py-16">
            <Spinner label="Loading products…" />
          </div>
        ) : rows.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-semibold">No products found</p>
            <p className="text-sm text-muted">Try another name, SKU or filter. Only published, active items are sellable.</p>
          </div>
        ) : (
          <ul
            className={`grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4 ${loading ? "opacity-60" : ""}`}
            aria-busy={loading}
          >
            {rows.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} disabled={disabled} onPick={onPick} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {lastPage > 1 ? (
        <div className="flex items-center justify-between border-t border-[var(--color-border)] px-3 py-2 text-xs">
          <Button size="sm" variant="secondary" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-muted">
            Page {page} of {lastPage}
          </span>
          <Button size="sm" variant="secondary" disabled={page >= lastPage || loading} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      ) : null}
    </section>
  );
});

function ProductCard({
  product,
  disabled,
  onPick,
}: {
  product: PosProductCard;
  disabled?: boolean;
  onPick: (p: PosProductCard) => void;
}) {
  const out = !product.in_stock;
  const low = product.in_stock && product.available <= 3;
  return (
    <button
      type="button"
      disabled={disabled || out}
      onClick={() => onPick(product)}
      aria-label={`${product.name}${product.has_variants ? ", choose variant" : ", add to cart"}`}
      className="group flex h-full w-full flex-col overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white text-left admin-transition hover:border-[var(--color-primary)]/50 hover:shadow-[var(--shadow-md)] disabled:cursor-not-allowed disabled:opacity-55"
    >
      <div className="relative aspect-square w-full bg-[var(--color-surface-low)]">
        {product.image_url ? (
          <img src={product.image_url} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-2xl font-semibold text-muted">
            {product.name.slice(0, 1).toUpperCase()}
          </div>
        )}
        {product.has_variants ? (
          <span className="absolute left-2 top-2 rounded-[var(--radius-pill)] bg-[var(--color-primary)] px-2 py-0.5 text-[10px] font-bold text-white">
            {product.variant_count} variants
          </span>
        ) : null}
        <span
          className={`absolute right-2 top-2 rounded-[var(--radius-pill)] px-2 py-0.5 text-[10px] font-bold ${
            out
              ? "bg-[var(--color-danger-soft)] text-[var(--color-danger)]"
              : low
                ? "bg-[var(--color-warning-soft)] text-[var(--color-warning)]"
                : "bg-[var(--color-success-soft)] text-[var(--color-success)]"
          }`}
        >
          {out ? "Out of stock" : `${formatCount(product.available)} in stock`}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-0.5 p-2.5">
        <span className="line-clamp-2 text-sm font-semibold leading-snug">{product.name}</span>
        <span className="truncate text-[11px] text-muted">
          {[product.brand?.name, product.sku].filter(Boolean).join(" · ") || product.category?.name || "\u00a0"}
        </span>
        <span className="mt-auto pt-1 text-sm font-bold text-[var(--color-primary)]">
          {priceRange(product.price_min_amount_minor, product.price_max_amount_minor, (n) => formatMinor(n))}
          {product.compare_at_amount_minor && product.compare_at_amount_minor > product.price_min_amount_minor ? (
            <span className="ml-1.5 text-[11px] font-medium text-muted line-through">
              {formatMinor(product.compare_at_amount_minor)}
            </span>
          ) : null}
        </span>
      </div>
    </button>
  );
}
