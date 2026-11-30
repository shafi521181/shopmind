import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { formatMinor } from "@/lib/money";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  getAbandonedCartSettings,
  listAbandonedCarts,
  markAbandonedCartRecovery,
  type AbandonedCart,
  type AbandonedCartReadiness,
} from "@/services/marketing";

export function AbandonedCartsPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<AbandonedCart[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [hours, setHours] = useState("24");
  const [recoveryStatus, setRecoveryStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState<number | null>(null);
  const [readiness, setReadiness] = useState<AbandonedCartReadiness | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { idle_hours: hours, page: String(page) };
      if (recoveryStatus) params.recovery_status = recoveryStatus;
      const res = await listAbandonedCarts(params);
      const p = unwrapPaginator<AbandonedCart>(res);
      setRows(p.rows);
      setMeta(p.meta);
    } catch (err) {
      pushToast({ title: "Abandoned carts failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [hours, page, pushToast, recoveryStatus]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  useEffect(() => {
    void getAbandonedCartSettings()
      .then((res) => setReadiness(res.data))
      .catch(() => setReadiness(null));
  }, []);

  const columns: Column<AbandonedCart>[] = [
    { id: "id", header: "Cart", cell: (r) => `#${r.id}` },
    {
      id: "customer",
      header: "Customer",
      cell: (r) => r.user?.email ?? (r.user_id ? `User #${r.user_id}` : "Guest"),
    },
    {
      id: "items",
      header: "Items",
      cell: (r) => (Array.isArray(r.items) ? r.items.length : 0),
    },
    {
      id: "value",
      header: "Cart value",
      cell: (r) => (
        <span className="font-semibold tabular-nums">
          {formatMinor(r.subtotal_amount_minor ?? 0)}
        </span>
      ),
    },
    {
      id: "consent",
      header: "Marketing consent",
      cell: (r) =>
        r.marketing_email_consent === "granted" ? (
          <Badge tone="success">Opted in</Badge>
        ) : (
          <Badge tone="warn">No consent</Badge>
        ),
    },
    {
      id: "rec",
      header: "Recovery",
      cell: (r) => (
        <div className="flex flex-col gap-0.5">
          <StatusBadge status={r.recovery_status ?? "none"} />
          <span className="text-[11px] text-muted">
            {r.recovery_attempts ?? 0} attempt(s)
          </span>
        </div>
      ),
    },
    {
      id: "updated",
      header: "Last activity",
      cell: (r) => (r.updated_at ? new Date(r.updated_at).toLocaleString() : "—"),
    },
    {
      id: "action",
      header: "Action",
      cell: (r) => {
        const consented = r.marketing_email_consent === "granted";
        return (
          <Button
            variant="secondary"
            className="!px-2 !py-1 text-xs"
            disabled={!consented || sendingId === r.id}
            title={
              consented
                ? "Queue & log consent-verified recovery notice"
                : "Blocked: customer has not granted marketing_email consent"
            }
            onClick={() => {
              setSendingId(r.id);
              void markAbandonedCartRecovery(r.id)
                .then(() => {
                  pushToast({
                    title: "Recovery queued",
                    description: "Consent verified and recovery state updated.",
                    tone: "success",
                  });
                  return load();
                })
                .catch((err) =>
                  pushToast({ title: "Recovery blocked", description: errorMessage(err), tone: "error" }),
                )
                .finally(() => setSendingId(null));
            }}
          >
            {sendingId === r.id ? "Logging…" : "Queue recovery"}
          </Button>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Growth", to: "/growth/promotions" }, { label: "Abandoned carts" }]}
        title="Abandoned cart recovery"
        description="Open carts idle beyond the threshold. Recovery notices are strictly consent-gated and never sent without opt-in."
      />
      <div className="surface-panel flex flex-wrap items-end gap-3 p-4">
        <Input
          label="Idle hours"
          type="number"
          min={1}
          value={hours}
          onChange={(e) => {
            setPage(1);
            setHours(e.target.value);
          }}
        />
        <Select
          label="Recovery status"
          value={recoveryStatus}
          onChange={(e) => {
            setPage(1);
            setRecoveryStatus(e.target.value);
          }}
        >
          <option value="">All</option>
          <option value="none">None</option>
          <option value="queued">Queued</option>
          <option value="sent">Sent</option>
          <option value="failed">Failed</option>
          <option value="suppressed">Suppressed</option>
          <option value="recovered">Recovered</option>
        </Select>
        <Button onClick={() => void load()}>Refresh</Button>
      </div>
      {readiness ? (
        <div className="surface-panel space-y-1 p-4 text-sm">
          <p className="font-medium">
            Mail transport: {readiness.transport}
            {readiness.transport_is_mock ? " (mock — no real SMTP)" : ""} · delivery{" "}
            {readiness.delivery_status}
          </p>
          <p className="text-muted">
            Idle {readiness.idle_hours}h · max {readiness.max_attempts} attempts · sent{" "}
            {readiness.stats?.sent ?? 0} · suppressed {readiness.stats?.suppressed ?? 0} · recovered{" "}
            {readiness.stats?.carts_recovered ?? 0}
          </p>
        </div>
      ) : null}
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
        emptyTitle="No abandoned carts matching threshold"
        emptyDescription="Lower idle hours or clear the recovery status filter."
      />
    </div>
  );
}
