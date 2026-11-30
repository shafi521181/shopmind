import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AdminSectionHeader } from "@/components/ui/AdminSectionHeader";
import { Badge } from "@/components/ui/Badge";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { KpiCard } from "@/components/ui/KpiCard";
import { Spinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { formatCount, formatMinor } from "@/lib/money";
import { unwrapPaginator } from "@/lib/paginator";
import {
  fetchAiUsage,
  fetchAnalyticsDashboard,
  fetchInventoryAlerts,
  fetchPendingApprovals,
  fetchRecentOrders,
  fetchSupportTickets,
  type AnalyticsDashboard,
  type OrderRow,
} from "@/services/dashboard";
import { ApiError } from "@/services/api-client";

function asArray(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    const data = (payload as { data?: unknown }).data;
    if (Array.isArray(data)) return data;
    if (data && typeof data === "object" && Array.isArray((data as { data?: unknown }).data)) {
      return (data as { data: unknown[] }).data;
    }
  }
  return [];
}

function normalizeOrders(payload: unknown): OrderRow[] {
  const rows = asArray(payload);
  const out: OrderRow[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object" || !("order_number" in row)) continue;
    const r = row as Record<string, unknown>;
    const totals = r.totals as { total_amount_minor?: number } | undefined;
    out.push({
      id: Number(r.id ?? 0),
      order_number: String(r.order_number),
      status: String(r.status ?? ""),
      payment_status: String(r.payment_status ?? ""),
      channel: String(r.channel ?? "storefront"),
      total_amount_minor: Number(r.total_amount_minor ?? totals?.total_amount_minor ?? 0),
      currency_code: String(r.currency_code ?? "BDT"),
      placed_at: String(r.placed_at ?? new Date().toISOString()),
    });
  }
  return out;
}

function StatusDistribution({ orders }: { orders: OrderRow[] }) {
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of orders) {
      const key = o.status || "unknown";
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [orders]);

  const total = orders.length || 1;

  if (orders.length === 0) {
    return (
      <EmptyState
        title="No order status data"
        description="Statuses appear when recent orders load from the API."
      />
    );
  }

  return (
    <ul className="space-y-3">
      {counts.map(([status, count]) => {
        const pct = Math.round((count / total) * 100);
        return (
          <li key={status}>
            <div className="mb-1 flex items-center justify-between gap-2 text-sm">
              <StatusBadge status={status} />
              <span className="tabular-nums text-muted">
                {count} · {pct}%
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-[var(--radius-pill)] bg-[var(--color-surface-low)]">
              <div
                className="h-full rounded-[var(--radius-pill)] bg-[var(--color-primary)]"
                style={{ width: `${pct}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function DashboardPage() {
  const { hasPermission, hasAnyPermission } = useAuth();
  const { pushToast } = useUi();
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<AnalyticsDashboard | null>(null);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [alertCount, setAlertCount] = useState(0);
  const [ticketCount, setTicketCount] = useState(0);
  const [approvalCount, setApprovalCount] = useState(0);
  const [aiCount, setAiCount] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const nextErrors: string[] = [];

      if (hasPermission("analytics.view")) {
        try {
          const res = await fetchAnalyticsDashboard({ channel: "all" });
          if (!cancelled) setAnalytics(res.data);
        } catch (err) {
          nextErrors.push(
            err instanceof ApiError ? `Analytics: ${err.message}` : "Analytics unavailable",
          );
        }
      }

      if (hasPermission("orders.manage")) {
        try {
          const res = await fetchRecentOrders({ per_page: "20" });
          if (!cancelled) setOrders(normalizeOrders(res.data).slice(0, 20));
        } catch (err) {
          nextErrors.push(
            err instanceof ApiError ? `Orders: ${err.message}` : "Orders unavailable",
          );
        }
      }

      if (hasPermission("inventory.manage")) {
        try {
          const res = await fetchInventoryAlerts();
          if (!cancelled) setAlertCount(unwrapPaginator(res).meta.total);
        } catch {
          /* optional */
        }
      }

      if (hasAnyPermission(["tickets.manage", "crm.view"])) {
        try {
          const res = await fetchSupportTickets();
          if (!cancelled) setTicketCount(unwrapPaginator(res).meta.total);
        } catch {
          /* optional */
        }
      }

      if (hasPermission("finance.view")) {
        try {
          const res = await fetchPendingApprovals();
          if (!cancelled) setApprovalCount(unwrapPaginator(res).meta.total);
        } catch {
          /* optional */
        }
      }

      if (hasAnyPermission(["ai.view", "ai.manage"])) {
        try {
          const res = await fetchAiUsage();
          if (!cancelled) setAiCount(unwrapPaginator(res).meta.total);
        } catch {
          /* optional */
        }
      }

      if (!cancelled) {
        setErrors(nextErrors);
        setLoading(false);
        if (nextErrors.length) {
          pushToast({
            title: "Some dashboard panels failed",
            description: "Permission or API availability — backend remains authoritative.",
            tone: "error",
          });
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [hasPermission, hasAnyPermission, pushToast]);

  const orderColumns = useMemo<Column<OrderRow>[]>(
    () => [
      {
        id: "order_number",
        header: "Order",
        sortable: true,
        filterable: true,
        sortValue: (r) => r.order_number,
        filterValue: (r) => r.order_number,
        cell: (r) => (
          <Link
            className="font-semibold text-[var(--color-primary)] hover:underline"
            to={`/commerce/orders/${r.order_number}`}
          >
            {r.order_number}
          </Link>
        ),
      },
      {
        id: "channel",
        header: "Channel",
        sortable: true,
        sortValue: (r) => r.channel ?? "",
        cell: (r) => <Badge tone="violet">{r.channel ?? "storefront"}</Badge>,
      },
      {
        id: "status",
        header: "Status",
        sortable: true,
        sortValue: (r) => r.status,
        cell: (r) => (
          <div className="flex flex-col gap-1">
            <StatusBadge status={r.status} />
            <span className="text-[11px] text-muted">{r.payment_status}</span>
          </div>
        ),
      },
      {
        id: "total",
        header: "Total",
        sortable: true,
        sortValue: (r) => r.total_amount_minor,
        cell: (r) => (
          <span className="font-semibold tabular-nums">
            {formatMinor(r.total_amount_minor, r.currency_code)}
          </span>
        ),
      },
      {
        id: "placed_at",
        header: "Placed",
        sortable: true,
        sortValue: (r) => r.placed_at,
        cell: (r) => (
          <span className="text-xs text-muted">{new Date(r.placed_at).toLocaleString("en-BD")}</span>
        ),
      },
    ],
    [],
  );

  const metrics = analytics?.metrics;

  return (
    <div className="flex flex-col gap-5">
      <Breadcrumbs items={[{ label: "Overview" }, { label: "Executive dashboard" }]} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[var(--text-2xl)] font-bold tracking-tight text-[var(--color-text-primary)] md:text-[1.75rem]">
            Operations overview
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            KPIs exclude cancelled, returned, failed, and refunded orders. Orders placed ≠ payments captured ≠ settlements.
            {analytics ? ` Timezone ${analytics.timezone}.` : null}
          </p>
        </div>
        {loading ? <Spinner label="Refreshing…" /> : null}
      </div>

      {errors.length ? (
        <ErrorState title="Some dashboard panels unavailable" description={errors.join(" · ")} />
      ) : null}

      {!hasPermission("analytics.view") ? (
        <EmptyState
          title="Analytics permission required"
          description="Ask for analytics.view to load KPI cards from /staff/analytics/dashboard."
        />
      ) : (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Valid orders"
            value={formatCount(metrics?.orders_placed_count)}
            hint={`${analytics?.from ?? "30d"} → ${analytics?.to ?? "today"}`}
            period="API"
            source={analytics?.definitions?.orders_placed_count?.source}
          />
          <KpiCard
            label="GMV (valid orders)"
            value={formatMinor(metrics?.orders_placed_gmv_minor)}
            hint="Excludes cancelled/refunded"
            period="API"
            source={analytics?.definitions?.orders_placed_gmv_minor?.source}
          />
          <KpiCard
            label="Payments captured"
            value={formatMinor(metrics?.payments_captured_amount_minor)}
            hint="Posted ledger captures"
            period="API"
            source={analytics?.definitions?.payments_captured_amount_minor?.source}
          />
          <KpiCard
            label="Recognized net revenue"
            value={formatMinor(metrics?.recognized_revenue_amount_minor)}
            hint="Captures minus refunds"
            period="API"
            source={analytics?.definitions?.recognized_revenue_amount_minor?.source}
          />
        </section>
      )}

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Inventory alerts"
          value={formatCount(alertCount)}
          hint="Open ATS alerts"
          period="Live"
          source="inventory alerts"
        />
        <KpiCard
          label="Support queue"
          value={formatCount(ticketCount)}
          hint="Staff ticket queue"
          period="Live"
          source="staff tickets"
        />
        <KpiCard
          label="Pending approvals"
          value={formatCount(approvalCount)}
          hint="Finance approvals"
          period="Live"
          source="finance approvals"
        />
        <KpiCard
          label="AI ops calls"
          value={formatCount(aiCount)}
          hint="Recorded usage logs"
          period="Live"
          source="AI usage"
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.45fr_1fr]">
        <div className="flex flex-col gap-3">
          <AdminSectionHeader
            title="Recent orders"
            description="From /staff/orders — open a row for fulfillment."
            actions={
              hasPermission("orders.manage") ? (
                <Link
                  to="/commerce/orders"
                  className="text-sm font-semibold text-[var(--color-primary)] hover:underline"
                >
                  View all
                </Link>
              ) : null
            }
          />
          {hasPermission("orders.manage") ? (
            <DataTable
              columns={orderColumns}
              rows={orders}
              rowKey={(r) => r.id || r.order_number}
              loading={loading}
              emptyTitle="No recent orders"
              emptyDescription="Orders from /staff/orders will appear here when available."
              pageSize={8}
            />
          ) : (
            <EmptyState title="Orders permission required" description="Need orders.manage." />
          )}
        </div>

        <div className="flex flex-col gap-3">
          <article className="surface-panel p-4 md:p-5">
            <AdminSectionHeader
              title="Order status mix"
              description="Distribution of loaded recent orders."
            />
            <div className="mt-4">
              <StatusDistribution orders={orders} />
            </div>
          </article>

          <article className="surface-panel p-4 md:p-5">
            <AdminSectionHeader title="Revenue & channel summary" description="Posted settlements and POS." />
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Recognized revenue</dt>
                <dd className="font-semibold tabular-nums">
                  {formatMinor(metrics?.recognized_revenue_amount_minor)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Net settlements</dt>
                <dd className="font-semibold tabular-nums">
                  {formatMinor(metrics?.settlements_received_amount_minor)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">POS sales</dt>
                <dd className="font-semibold tabular-nums">
                  {formatMinor(metrics?.pos_sales_amount_minor)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">AOV</dt>
                <dd className="font-semibold tabular-nums">
                  {formatMinor(metrics?.aov_minor)}
                </dd>
              </div>
            </dl>
            {analytics?.anti_double_count?.length ? (
              <ul className="mt-3 list-disc space-y-1 pl-4 text-[11px] text-muted">
                {analytics.anti_double_count.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            ) : null}
          </article>

          <article className="surface-panel p-4 md:p-5">
            <AdminSectionHeader
              title="Quick operational queues"
              description="Real queue counts."
            />
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex justify-between gap-2">
                <span className="text-muted">Open inventory alerts</span>
                <span className="font-semibold">{formatCount(alertCount)}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-muted">AI usage calls</span>
                <span className="font-semibold">{formatCount(aiCount)}</span>
              </li>
              <li className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/commerce/inventory/alerts"
                  className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
                >
                  Inventory alerts →
                </Link>
                <Link
                  to="/finance/analytics"
                  className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
                >
                  Full analytics →
                </Link>
              </li>
            </ul>
          </article>
        </div>
      </section>
    </div>
  );
}
