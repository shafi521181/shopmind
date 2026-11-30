import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Drawer } from "@/components/ui/Drawer";
import { SearchInput } from "@/components/ui/SearchInput";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { formatMinor } from "@/lib/money";
import { unwrapPaginator } from "@/lib/paginator";

type Row = Record<string, unknown>;

export function GenericFinanceListPage({
  title,
  description,
  crumb,
  loader,
  detailLoader,
  searchable = false,
  amountKeys = ["amount_minor", "total_amount_minor", "net_amount_minor", "balance_amount_minor"],
}: {
  title: string;
  description: string;
  crumb: string;
  loader: (params?: Record<string, string>) => Promise<{ data: unknown }>;
  detailLoader?: (id: number | string) => Promise<{ data: Record<string, unknown> }>;
  searchable?: boolean;
  amountKeys?: string[];
}) {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [lastPage, setLastPage] = useState(1);
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);

  async function fetchRows(targetPage = page, query = q) {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(targetPage), per_page: "25" };
      if (query.trim()) params.q = query.trim();
      const res = await loader(params);
      const parsed = unwrapPaginator<Row>(res);
      if (parsed.rows.length > 0 || parsed.meta.total > 0) {
        setRows(parsed.rows);
        setTotal(parsed.meta.total);
        setLastPage(parsed.meta.last_page);
      } else {
        const list = unwrapList<Row>(res.data);
        setRows(list);
        setTotal(list.length);
        setLastPage(1);
      }
    } catch (err) {
      pushToast({ title: `${title} load failed`, description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => fetchRows(page, q));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const columns: Column<Row>[] = [
    {
      id: "id",
      header: "Ref / ID",
      cell: (r) =>
        String(
          r.transaction_ref ??
            r.invoice_number ??
            r.refund_ref ??
            r.batch_ref ??
            r.credit_note_number ??
            `#${r.id ?? "—"}`,
        ),
    },
    {
      id: "status",
      header: "Status",
      cell: (r) => <StatusBadge status={String(r.status ?? "—")} />,
    },
    {
      id: "amount",
      header: "Amount",
      cell: (r) => {
        for (const key of amountKeys) {
          if (r[key] != null) return formatMinor(Number(r[key]), String(r.currency_code ?? "BDT"));
        }
        return "—";
      },
    },
    {
      id: "meta",
      header: "Association",
      cell: (r) => {
        const order = r.order as { order_number?: string } | undefined;
        if (order?.order_number) {
          return (
            <Link className="font-medium text-[var(--color-primary)] hover:underline" to={`/commerce/orders/${order.order_number}`}>
              {order.order_number}
            </Link>
          );
        }
        return String(r.provider ?? r.provider_txn_id ?? r.order_id ?? "—");
      },
    },
    ...(detailLoader
      ? [
          {
            id: "actions",
            header: "Details",
            cell: (r: Row) => (
              <Button
                variant="secondary"
                className="!px-2 !py-1 text-xs"
                onClick={() =>
                  void detailLoader(Number(r.id))
                    .then((res) => setDetail(res.data))
                    .catch((err) =>
                      pushToast({ title: "Detail load failed", description: errorMessage(err), tone: "error" }),
                    )
                }
              >
                View
              </Button>
            ),
          },
        ]
      : []),
  ];

  const orderObj = detail?.order as { order_number?: string; status?: string; payment_status?: string } | undefined;

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Finance", to: "/finance" }, { label: crumb }]}
        title={title}
        description={description}
        actions={
          <Button variant="secondary" onClick={() => void fetchRows(page, q)}>
            Refresh
          </Button>
        }
      />

      {searchable ? (
        <div className="surface-panel flex gap-2 p-4">
          <div className="flex-1">
            <SearchInput
              label="Search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Reference, order #, or provider txn"
            />
          </div>
          <div className="flex items-end">
            <Button
              onClick={() => {
                setPage(1);
                void fetchRows(1, q);
              }}
            >
              Search
            </Button>
          </div>
        </div>
      ) : null}

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => String(r.id ?? Math.random())}
        loading={loading}
        server={{
          page,
          pageCount: lastPage,
          total,
          pageSize: 25,
          onPageChange: (next) => setPage(next),
        }}
      />

      <Drawer open={detail != null} onClose={() => setDetail(null)} title={`${title} · Read-only detail`}>
        {detail ? (
          <div className="space-y-3 p-4 text-sm">
            {orderObj?.order_number ? (
              <div className="rounded border border-[var(--color-border)] p-3">
                <p className="text-xs font-semibold uppercase text-muted">Order association</p>
                <Link
                  className="font-semibold text-[var(--color-primary)] hover:underline"
                  to={`/commerce/orders/${orderObj.order_number}`}
                >
                  {orderObj.order_number}
                </Link>{" "}
                ({orderObj.status} · {orderObj.payment_status})
              </div>
            ) : null}
            <pre className="overflow-auto rounded bg-[var(--color-canvas)] p-3 text-xs">
              {JSON.stringify(detail, null, 2)}
            </pre>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
