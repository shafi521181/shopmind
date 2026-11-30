import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  activateCampaign,
  listCampaigns,
  pauseCampaign,
  type Campaign,
} from "@/services/marketing";

export function FlashSalesPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<Campaign[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listCampaigns({ flash_only: "1", page: String(page) });
      const p = unwrapPaginator<Campaign>(res);
      setRows(p.rows);
      setMeta(p.meta);
    } catch (err) {
      pushToast({ title: "Flash sales load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const columns: Column<Campaign>[] = [
    {
      id: "name",
      header: "Flash sale",
      cell: (r) => (
        <Link className="text-[var(--color-ai-violet)]" to={`/growth/promotions/builder?id=${r.id}`}>
          {r.name}
        </Link>
      ),
    },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    {
      id: "window",
      header: "Schedule",
      cell: (r) =>
        `${r.starts_at ? new Date(r.starts_at).toLocaleString() : "—"} → ${
          r.ends_at ? new Date(r.ends_at).toLocaleString() : "—"
        }`,
    },
    {
      id: "actions",
      header: "Controls",
      cell: (r) => (
        <div className="flex gap-1.5">
          {r.status === "active" ? (
            <Button
              variant="secondary"
              className="!px-2 !py-1 text-xs"
              onClick={() =>
                void pauseCampaign(r.id)
                  .then(() => {
                    pushToast({ title: "Flash sale paused", tone: "success" });
                    return load();
                  })
                  .catch((err) =>
                    pushToast({ title: "Pause failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Pause
            </Button>
          ) : r.status === "paused" || r.status === "approved" ? (
            <Button
              variant="secondary"
              className="!px-2 !py-1 text-xs"
              onClick={() =>
                void activateCampaign(r.id)
                  .then(() => {
                    pushToast({ title: "Flash sale activated", tone: "success" });
                    return load();
                  })
                  .catch((err) =>
                    pushToast({ title: "Activate failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Activate
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Growth", to: "/growth/promotions" }, { label: "Flash sales" }]}
        title="Flash sale management"
        description="Time-boxed flash campaigns with schedule enforcement."
        actions={
          <Link to="/growth/promotions/builder?flash=1">
            <Button>New flash sale</Button>
          </Link>
        }
      />
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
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
    </div>
  );
}
