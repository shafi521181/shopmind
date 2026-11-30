import { Button } from "@/components/ui/Button";

export function Pagination({
  page,
  pageCount,
  onPageChange,
  total,
  pageSize,
  serverMode = false,
  pageSizes,
  onPageSizeChange,
}: {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  total?: number;
  pageSize?: number;
  serverMode?: boolean;
  pageSizes?: readonly number[];
  onPageSizeChange?: (size: number) => void;
}) {
  const size = pageSize ?? 10;
  const start = total && total > 0 ? (page - 1) * size + 1 : 0;
  const end = total ? Math.min(page * size, total) : 0;

  if (pageCount <= 1 && !total) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <span className="text-muted">
        {typeof total === "number" ? (
          <>
            Showing <span className="font-semibold text-[var(--color-text-primary)]">{start}</span>
            –
            <span className="font-semibold text-[var(--color-text-primary)]">{end}</span> of{" "}
            <span className="font-semibold text-[var(--color-text-primary)]">{total}</span>
            <span className="ml-2 text-[11px] opacity-70">
              {serverMode ? "server page" : "client page"}
            </span>
          </>
        ) : (
          <>
            Page {page} of {pageCount}
          </>
        )}
      </span>
      <div className="flex flex-wrap items-center gap-2">
        {serverMode && onPageSizeChange && pageSizes ? (
          <label className="flex items-center gap-1.5 text-xs text-muted">
            Rows
            <select
              className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-2 py-1 text-sm text-[var(--color-text-primary)]"
              value={size}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              {pageSizes.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Previous
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
