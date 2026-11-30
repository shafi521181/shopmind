import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { KpiCard } from "@/components/ui/KpiCard";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { buildListQuery, useServerTable } from "@/hooks/useServerTable";
import { formatMinor } from "@/lib/money";
import { unwrapPaginator } from "@/lib/paginator";
import { listOrders, ordersSummary, type StaffOrder } from "@/services/orders";

export function OrderDirectoryPage() {
  const { pushToast } = useUi();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<Array<string | number>>([]);
  const [summary, setSummary] = useState({ total: 0, placed: 0, delivered: 0, cancelled: 0 });

  const table = useServerTable<StaffOrder>({
    urlKey: "orders",
    defaultSort: "placed_at",
    defaultDirection: "desc",
    defaultFilters: {
      queue: "",
      status: "",
      payment_status: "",
      fulfillment_status: "",
      placed_from: "",
      placed_to: "",
    },
    fetchPage: async (query, signal) => {
      const qs = buildListQuery(query);
      const res = await listOrders(Object.fromEntries(new URLSearchParams(qs).entries()), {
        signal,
      });
      return unwrapPaginator<StaffOrder>(res);
    },
  });

  useEffect(() => {
    const controller = new AbortController();
    void ordersSummary(
      {
        ...(table.filters.placed_from ? { placed_from: table.filters.placed_from } : {}),
        ...(table.filters.placed_to ? { placed_to: table.filters.placed_to } : {}),
      },
      { signal: controller.signal },
    )
      .then((res) => setSummary(res.data))
      .catch(() => undefined);
    return () => controller.abort();
  }, [table.filters.placed_from, table.filters.placed_to]);

  useEffect(() => {
    if (table.error) {
      pushToast({ title: "Orders load failed", description: table.error, tone: "error" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table.error]);

  const columns = useMemo<Column<StaffOrder>[]>(
    () => [
      {
        id: "order_number",
        header: "Order",
        sortable: true,
        cell: (r) => (
          <div>
            <Link
              className="font-semibold text-[var(--color-primary)] hover:underline"
              to={`/commerce/orders/${r.order_number}`}
            >
              {r.order_number}
            </Link>
            <p className="text-xs text-muted">
              {r.customer_name ?? r.customer_email ?? r.guest_email ?? "Guest"}
            </p>
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        sortable: true,
        cell: (r) => <StatusBadge status={r.status} />,
      },
      {
        id: "payment",
        header: "Payment",
        cell: (r) => (
          <div>
            <StatusBadge status={r.payment_status} />
            <p className="text-[11px] text-muted">{r.payment_method_code ?? "—"}</p>
          </div>
        ),
      },
      {
        id: "shipping",
        header: "Shipping",
        cell: (r) => <span className="text-xs">{r.shipping_method_code ?? "—"}</span>,
        className: "hidden xl:table-cell",
      },
      {
        id: "warehouse",
        header: "Warehouse",
        cell: (r) => <span className="text-xs">{r.warehouse?.name ?? "—"}</span>,
        className: "hidden xl:table-cell",
      },
      {
        id: "fulfillment",
        header: "Fulfillment",
        cell: (r) => <StatusBadge status={r.fulfillment_status ?? "—"} />,
        className: "hidden lg:table-cell",
      },
      {
        id: "total",
        header: "Total",
        sortable: true,
        cell: (r) => (
          <div>
            <span className="font-semibold tabular-nums">
              {formatMinor(
                r.total_amount_minor ?? r.totals?.total_amount_minor,
                r.currency_code ?? "BDT",
              )}
            </span>
            {typeof r.items_count === "number" ? (
              <p className="text-[11px] text-muted">{r.items_count} items</p>
            ) : null}
          </div>
        ),
      },
      {
        id: "placed_at",
        header: "Placed",
        sortable: true,
        cell: (r) => (
          <span className="text-xs text-muted">
            {r.placed_at ? new Date(r.placed_at).toLocaleString() : "—"}
          </span>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        cell: (r) => (
          <ActionMenu
            label={`Actions for ${r.order_number}`}
            items={[
              {
                id: "view",
                label: "View / fulfill",
                onSelect: () => navigate(`/commerce/orders/${r.order_number}`),
              },
            ]}
          />
        ),
      },
    ],
    [navigate],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        crumbs={[{ label: "Commerce" }, { label: "Orders" }]}
        title="Orders"
        description="Queues use existing order, confirmation, pick, and shipping fields. Open a row to fulfill it."
        actions={
          <Button variant="secondary" onClick={() => table.reload()}>
            Refresh
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total orders"
          value={String(summary.total)}
          hint="Authoritative count for date window"
          period="Live"
          source="orders/summary"
        />
        <KpiCard label="Placed" value={String(summary.placed)} period="Live" source="orders/summary" />
        <KpiCard
          label="Delivered"
          value={String(summary.delivered)}
          period="Live"
          source="orders/summary"
        />
        <KpiCard
          label="Cancelled"
          value={String(summary.cancelled)}
          period="Live"
          source="orders/summary"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {([
          ["", "All"],
          ["placed", "Placed"],
          ["confirmed", "Confirmed"],
          ["picking", "Ready for picking"],
          ["packing", "Packing"],
          ["ready", "Ready for dispatch"],
          ["shipped", "Shipped"],
          ["delivered", "Delivered"],
          ["cancelled", "Cancelled"],
          ["returned", "Returned"],
        ] as const).map(([id, label]) => (
          <Button
            key={id || "all"}
            variant={table.filters.queue === id ? "primary" : "secondary"}
            onClick={() => table.setFilter("queue", id)}
          >
            {label}
          </Button>
        ))}
      </div>

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3 xl:grid-cols-6">
        <SearchInput
          label="Search"
          value={table.search}
          onChange={(e) => table.setSearch(e.target.value)}
          placeholder="Order #, customer, email"
        />
        <Select
          label="Status"
          value={table.filters.status}
          onChange={(e) => table.setFilter("status", e.target.value)}
        >
          <option value="">All</option>
          <option value="placed">Placed</option>
          <option value="paid">Paid</option>
          <option value="fulfilling">Fulfilling</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
          <option value="returned">Returned</option>
        </Select>
        <Select
          label="Payment"
          value={table.filters.payment_status}
          onChange={(e) => table.setFilter("payment_status", e.target.value)}
        >
          <option value="">All</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </Select>
        <Select
          label="Fulfillment"
          value={table.filters.fulfillment_status}
          onChange={(e) => table.setFilter("fulfillment_status", e.target.value)}
        >
          <option value="">All</option>
          <option value="unfulfilled">Unfulfilled</option>
          <option value="partial">Partial</option>
          <option value="fulfilled">Fulfilled</option>
        </Select>
        <Input
          label="From"
          type="date"
          value={table.filters.placed_from}
          onChange={(e) => table.setFilter("placed_from", e.target.value)}
        />
        <Input
          label="To"
          type="date"
          value={table.filters.placed_to}
          onChange={(e) => table.setFilter("placed_to", e.target.value)}
        />
      </div>

      <div className="grid gap-3 md:hidden">
        {table.rows.length === 0 && !table.loading ? (
          <div className="surface-panel p-4 text-sm text-muted">No orders in this view.</div>
        ) : null}
        {table.rows.map((r) => (
          <Link
            key={r.order_number}
            to={`/commerce/orders/${r.order_number}`}
            className="surface-panel block space-y-2 p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{r.order_number}</span>
              <StatusBadge status={r.status} />
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <StatusBadge status={r.payment_status} />
              <StatusBadge status={r.fulfillment_status ?? "—"} />
            </div>
            <p className="text-sm font-semibold tabular-nums">
              {formatMinor(
                r.total_amount_minor ?? r.totals?.total_amount_minor,
                r.currency_code ?? "BDT",
              )}
            </p>
          </Link>
        ))}
      </div>

      <div className="hidden md:block">
        <DataTable
          columns={columns}
          rows={table.rows}
          rowKey={(r) => r.order_number}
          loading={table.loading}
          error={table.error}
          onRetry={table.reload}
          emptyTitle="No results"
          emptyDescription="Try adjusting filters or place a test order."
          selectable
          onSelectionChange={setSelected}
          server={{
            page: table.meta.current_page,
            pageCount: table.meta.last_page,
            total: table.meta.total,
            pageSize: table.perPage,
            sort: table.sort,
            direction: table.direction,
            onPageChange: table.setPage,
            onPageSizeChange: table.setPerPage,
            onSortChange: table.toggleSort,
            pageSizes: table.pageSizes,
          }}
          bulkActions={[
            {
              id: "open",
              label: "Open",
              variant: "secondary",
              disabled: selected.length !== 1,
              onClick: () => {
                const key = selected[0];
                if (key != null) navigate(`/commerce/orders/${key}`);
              },
            },
          ]}
        />
      </div>
    </div>
  );
}
