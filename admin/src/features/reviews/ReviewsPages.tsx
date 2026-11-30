import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Drawer } from "@/components/ui/Drawer";
import { Input } from "@/components/ui/Input";
import { KpiCard } from "@/components/ui/KpiCard";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { formatCount } from "@/lib/money";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  getReview,
  listReviews,
  moderateReview,
  reviewAnalytics,
  type Review,
} from "@/services/reviews";

export function ReviewModerationPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<Review[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [productId, setProductId] = useState("");
  const [target, setTarget] = useState<{ id: number; status: string } | null>(null);
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page) };
      if (statusFilter) params.status = statusFilter;
      if (productId) params.product_id = productId;
      const res = await listReviews(params);
      const p = unwrapPaginator<Review>(res);
      setRows(p.rows);
      setMeta(p.meta);
    } catch (err) {
      pushToast({ title: "Reviews failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, productId, pushToast, statusFilter]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const columns: Column<Review>[] = [
    { id: "id", header: "ID", cell: (r) => `#${r.id}` },
    { id: "product", header: "Product", cell: (r) => `#${r.product_id}` },
    { id: "rating", header: "Rating", cell: (r) => `${r.rating} ★` },
    { id: "title", header: "Title", cell: (r) => r.title ?? "—" },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    {
      id: "actions",
      header: "Moderate",
      cell: (r) => (
        <div className="flex flex-wrap gap-1.5 text-xs">
          {(["approved", "rejected", "hidden"] as const).map((status) => (
            <Button
              key={status}
              variant={status === "approved" ? "secondary" : "ghost"}
              className="!px-2 !py-1 text-xs"
              onClick={() => {
                setNote("");
                setTarget({ id: r.id, status });
              }}
            >
              {status}
            </Button>
          ))}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Reviews" }]}
        title="Review moderation"
        description="Moderate product reviews — statuses are pending, approved, rejected, or hidden."
        actions={
          <div className="flex flex-wrap items-end gap-2">
            <Input
              label="Product ID"
              value={productId}
              onChange={(e) => {
                setPage(1);
                setProductId(e.target.value);
              }}
              placeholder="Optional"
            />
            <Select
              label="Status"
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="hidden">Hidden</option>
              <option value="">All</option>
            </Select>
          </div>
        }
      />
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => String(r.id)}
        loading={loading}
        server={
          meta
            ? {
                page: meta.current_page,
                pageCount: meta.last_page,
                total: meta.total,
                pageSize: meta.per_page,
                onPageChange: setPage,
              }
            : undefined
        }
      />
      <ConfirmDialog
        open={target != null}
        title={`Mark review #${target?.id} as ${target?.status}?`}
        message="Creates an immutable moderation audit event."
        confirmLabel="Apply"
        danger={target?.status === "rejected" || target?.status === "hidden"}
        onCancel={() => setTarget(null)}
        onConfirm={() => {
          if (!target) return;
          const { id, status } = target;
          setTarget(null);
          void moderateReview(id, status, note || undefined)
            .then(() => {
              pushToast({ title: `Review ${status}`, tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Moderation failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}

export function ReviewReportingPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<Review[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<{
    review: Review;
    moderation_events: Array<Record<string, unknown>>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(async () => {
        if (!active) return;
        setLoading(true);
        const r = await listReviews({ page: String(page) });
        if (!active) return;
        const p = unwrapPaginator<Review>(r);
        setRows(p.rows);
        setMeta(p.meta);
      })
      .catch((err) => {
        if (active) pushToast({ title: "Reviews failed", description: errorMessage(err), tone: "error" });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, pushToast]);

  const columns: Column<Review>[] = [
    { id: "id", header: "ID", cell: (r) => `#${r.id}` },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { id: "rating", header: "Rating", cell: (r) => `${r.rating} ★` },
    {
      id: "body",
      header: "Excerpt",
      cell: (r) => (r.body ? String(r.body).slice(0, 80) : "—"),
    },
    {
      id: "detail",
      header: "",
      cell: (r) => (
        <Button
          variant="ghost"
          className="!px-2 !py-1 text-xs"
          onClick={() => {
            void getReview(r.id)
              .then((res) =>
                setDetail(
                  res.data as unknown as {
                    review: Review;
                    moderation_events: Array<Record<string, unknown>>;
                  },
                ),
              )
              .catch((err) =>
                pushToast({ title: "Detail failed", description: errorMessage(err), tone: "error" }),
              );
          }}
        >
          Moderation log
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Reviews", to: "/content/reviews" }, { label: "Reporting" }]}
        title="Review reporting"
        description="Review rows with moderation event history."
      />
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => String(r.id)}
        loading={loading}
        server={
          meta
            ? {
                page: meta.current_page,
                pageCount: meta.last_page,
                total: meta.total,
                pageSize: meta.per_page,
                onPageChange: setPage,
              }
            : undefined
        }
      />

      <Drawer
        open={detail != null}
        onClose={() => setDetail(null)}
        title={detail ? `Review #${detail.review.id} History` : "Moderation Log"}
      >
        {detail ? (
          <div className="space-y-3 text-sm">
            <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-low)] p-3">
              <p className="font-semibold">{detail.review.title ?? `Rating ${detail.review.rating}/5`}</p>
              <p className="mt-1 text-xs text-muted">{detail.review.body ?? "—"}</p>
            </div>
            {(detail.moderation_events ?? []).length === 0 ? (
              <p className="text-xs text-muted">No moderation transitions recorded.</p>
            ) : (
              <ul className="space-y-2">
                {detail.moderation_events.map((ev, idx) => (
                  <li key={String(ev.id ?? idx)} className="rounded border border-[var(--color-border)] p-2.5 text-xs">
                    <p className="font-semibold">
                      {String(ev.from_status ?? "—")} → {String(ev.to_status ?? "—")}
                    </p>
                    {ev.note ? <p className="text-muted">{String(ev.note)}</p> : null}
                    <p className="text-muted">
                      {ev.occurred_at ? new Date(String(ev.occurred_at)).toLocaleString() : "—"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}

export function ReviewAnalyticsPage() {
  const { pushToast } = useUi();
  const [data, setData] = useState<{
    by_status: Record<string, number>;
    total: number;
    note?: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void reviewAnalytics()
      .then((r) => setData(r.data))
      .catch((err) =>
        pushToast({ title: "Review analytics failed", description: errorMessage(err), tone: "error" }),
      )
      .finally(() => setLoading(false));
  }, [pushToast]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Reviews", to: "/content/reviews" }, { label: "Analytics" }]}
        title="Review analytics"
        description="Status counts from the reviews service — not invented engagement scores."
      />
      {loading ? (
        <Spinner label="Loading…" />
      ) : data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard label="Total" value={formatCount(data.total)} />
            {Object.entries(data.by_status ?? {}).map(([status, count]) => (
              <KpiCard key={status} label={status} value={formatCount(count)} />
            ))}
          </div>
          {data.note ? <p className="text-xs text-[var(--color-ink-muted)]">{data.note}</p> : null}
        </>
      ) : (
        <p className="text-sm text-[var(--color-ink-muted)]">No analytics payload.</p>
      )}
    </div>
  );
}
