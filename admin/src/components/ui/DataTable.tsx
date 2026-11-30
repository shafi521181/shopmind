import { useMemo, useState } from "react";
import { BulkActionBar, type BulkAction } from "@/components/ui/BulkActionBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { TableSkeleton } from "@/components/ui/LoadingSkeleton";
import { Button } from "@/components/ui/Button";

export type Column<T> = {
  id: string;
  header: string;
  sortable?: boolean;
  filterable?: boolean;
  cell: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number;
  filterValue?: (row: T) => string;
  /** Hide this column on narrow screens via CSS class */
  className?: string;
};

export type ServerTableState = {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  sort?: string;
  direction?: "asc" | "desc";
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  onSortChange?: (columnId: string) => void;
  pageSizes?: readonly number[];
};

type Props<T> = {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  /** Client-side page size when not using server mode */
  pageSize?: number;
  toolbar?: React.ReactNode;
  selectable?: boolean;
  bulkActions?: BulkAction[];
  onSelectionChange?: (keys: Array<string | number>) => void;
  /** When set, rows are treated as the current server page (no local sort/filter/page). */
  server?: ServerTableState;
  error?: string | null;
  onRetry?: () => void;
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  emptyTitle = "No results",
  emptyDescription = "Try adjusting filters or date range.",
  pageSize = 10,
  toolbar,
  selectable = false,
  bulkActions = [],
  onSelectionChange,
  server,
  error,
  onRetry,
}: Props<T>) {
  const [sortId, setSortId] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const selectionScope = `${server?.page ?? page}:${server?.pageSize ?? pageSize}`;
  const [selectionState, setSelectionState] = useState<{
    scope: string;
    keys: Set<string | number>;
  }>({ scope: selectionScope, keys: new Set() });
  const selected = useMemo(
    () =>
      selectionState.scope === selectionScope
        ? selectionState.keys
        : new Set<string | number>(),
    [selectionScope, selectionState],
  );

  const filtered = useMemo(() => {
    if (server) return rows;
    return rows.filter((row) =>
      columns.every((col) => {
        const q = filters[col.id]?.trim().toLowerCase();
        if (!q || !col.filterable) return true;
        const value = (col.filterValue?.(row) ?? "").toString().toLowerCase();
        return value.includes(q);
      }),
    );
  }, [rows, columns, filters, server]);

  const sorted = useMemo(() => {
    if (server) return filtered;
    if (!sortId) return filtered;
    const col = columns.find((c) => c.id === sortId);
    if (!col?.sortable) return filtered;
    const copy = [...filtered];
    copy.sort((a, b) => {
      const av = col.sortValue?.(a) ?? "";
      const bv = col.sortValue?.(b) ?? "";
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return copy;
  }, [filtered, columns, sortId, sortDir, server]);

  const pageCount = server ? Math.max(1, server.pageCount) : Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = server ? server.page : Math.min(page, pageCount);
  const start = server ? 0 : (safePage - 1) * pageSize;
  const pageRows = server ? sorted : sorted.slice(start, start + pageSize);
  const total = server ? server.total : sorted.length;
  const size = server ? server.pageSize : pageSize;
  const activeSort = server?.sort ?? sortId;
  const activeDir = server?.direction ?? sortDir;

  function emitSelection(next: Set<string | number>) {
    setSelectionState({ scope: selectionScope, keys: next });
    onSelectionChange?.(Array.from(next));
  }

  function toggleRow(key: string | number) {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    emitSelection(next);
  }

  function togglePage() {
    const keys = pageRows.map(rowKey);
    const allSelected = keys.length > 0 && keys.every((k) => selected.has(k));
    const next = new Set(selected);
    if (allSelected) keys.forEach((k) => next.delete(k));
    else keys.forEach((k) => next.add(k));
    emitSelection(next);
  }

  function handleSort(colId: string, sortable?: boolean) {
    if (!sortable) return;
    if (server?.onSortChange) {
      server.onSortChange(colId);
      return;
    }
    if (sortId === colId) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortId(colId);
      setSortDir("asc");
    }
  }

  if (loading) {
    return <TableSkeleton rows={6} />;
  }

  if (error) {
    return (
      <div className="surface-panel p-8 text-center">
        <EmptyState title="Could not load table" description={error} />
        {onRetry ? (
          <div className="mt-4">
            <Button variant="secondary" onClick={onRetry}>
              Retry
            </Button>
          </div>
        ) : null}
      </div>
    );
  }

  const pageKeys = pageRows.map(rowKey);
  const allPageSelected = pageKeys.length > 0 && pageKeys.every((k) => selected.has(k));
  const somePageSelected = pageKeys.some((k) => selected.has(k)) && !allPageSelected;

  return (
    <>
      <div className="surface-panel overflow-hidden">
        {toolbar ? (
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--color-border)] px-4 py-3">
            {toolbar}
          </div>
        ) : null}
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[var(--color-canvas)] text-[var(--table-header-size)] font-semibold uppercase tracking-[0.06em] text-muted">
              <tr>
                {selectable ? (
                  <th className="w-10 px-3 py-3">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-[var(--color-border)] accent-[var(--color-primary)]"
                      checked={allPageSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = somePageSelected;
                      }}
                      onChange={togglePage}
                      aria-label="Select all rows on this page"
                    />
                  </th>
                ) : null}
                {columns.map((col) => (
                  <th key={col.id} className={`px-4 py-3 font-semibold ${col.className ?? ""}`}>
                    <button
                      type="button"
                      className={`inline-flex items-center gap-1 ${col.sortable ? "hover:text-[var(--color-primary)]" : "cursor-default"}`}
                      disabled={!col.sortable}
                      onClick={() => handleSort(col.id, col.sortable)}
                    >
                      {col.header}
                      {activeSort === col.id ? (activeDir === "asc" ? " ↑" : " ↓") : null}
                    </button>
                    {!server && col.filterable ? (
                      <input
                        className="mt-1.5 block w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-2.5 py-1.5 text-[11px] font-normal normal-case tracking-normal text-[var(--color-text-primary)]"
                        placeholder="Filter"
                        value={filters[col.id] ?? ""}
                        onChange={(e) => {
                          setPage(1);
                          setFilters((prev) => ({ ...prev, [col.id]: e.target.value }));
                        }}
                      />
                    ) : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + (selectable ? 1 : 0)} className="p-6">
                    <EmptyState title={emptyTitle} description={emptyDescription} />
                  </td>
                </tr>
              ) : (
                pageRows.map((row) => {
                  const key = rowKey(row);
                  const isSelected = selected.has(key);
                  return (
                    <tr
                      key={key}
                      className={`border-t border-[var(--color-border)] admin-transition hover:bg-[var(--color-primary-soft)]/30 ${
                        isSelected ? "bg-[var(--color-primary-soft)]/40" : ""
                      }`}
                    >
                      {selectable ? (
                        <td className="px-3">
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-[var(--color-border)] accent-[var(--color-primary)]"
                            checked={isSelected}
                            onChange={() => toggleRow(key)}
                            aria-label={`Select row ${String(key)}`}
                          />
                        </td>
                      ) : null}
                      {columns.map((col) => (
                        <td
                          key={col.id}
                          className={`px-4 ${col.className ?? ""}`}
                          style={{
                            paddingTop: "var(--table-row-pad)",
                            paddingBottom: "var(--table-row-pad)",
                          }}
                        >
                          {col.cell(row)}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-[var(--color-border)] px-4 py-3">
          <Pagination
            page={safePage}
            pageCount={pageCount}
            total={total}
            pageSize={size}
            serverMode={Boolean(server)}
            pageSizes={server?.pageSizes}
            onPageSizeChange={
              server?.onPageSizeChange
                ? (nextSize) => {
                    onSelectionChange?.([]);
                    server.onPageSizeChange?.(nextSize);
                  }
                : undefined
            }
            onPageChange={(p) => {
              onSelectionChange?.([]);
              if (server) server.onPageChange(p);
              else setPage(p);
            }}
          />
        </div>
      </div>
      {selectable ? (
        <BulkActionBar
          count={selected.size}
          actions={bulkActions}
          onClear={() => emitSelection(new Set())}
        />
      ) : null}
    </>
  );
}
