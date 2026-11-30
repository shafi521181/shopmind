import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import {
  acknowledgeAlert,
  listAlerts,
  listReplenishment,
  type InventoryAlert,
} from "@/services/inventory";

export function AlertsPage() {
  const { pushToast } = useUi();
  const [alerts, setAlerts] = useState<InventoryAlert[]>([]);
  const [suggestions, setSuggestions] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const [a, r] = await Promise.all([listAlerts(), listReplenishment()]);
      setAlerts(unwrapList<InventoryAlert>(a.data));
      setSuggestions(unwrapList<Record<string, unknown>>(r.data));
    } catch (err) {
      pushToast({ title: "Alerts load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const columns: Column<InventoryAlert>[] = [
    { id: "id", header: "ID", cell: (r) => r.id },
    {
      id: "status",
      header: "Status",
      cell: (r) => <StatusBadge status={r.status} />,
    },
    { id: "warehouse", header: "Warehouse", cell: (r) => r.warehouse_id ?? "—" },
    { id: "variant", header: "Variant", cell: (r) => r.product_variant_id ?? "—" },
    {
      id: "triggered",
      header: "Triggered",
      cell: (r) => (r.triggered_at ? new Date(r.triggered_at).toLocaleString() : "—"),
    },
    {
      id: "actions",
      header: "Actions",
      cell: (r) =>
        r.status === "open" || r.status === "active" ? (
          <Button
            variant="secondary"
            className="!px-2 !py-1 text-xs"
            onClick={() =>
              void acknowledgeAlert(r.id)
                .then(() => {
                  pushToast({ title: "Alert acknowledged", tone: "success" });
                  return load();
                })
                .catch((err) =>
                  pushToast({
                    title: "Acknowledge failed",
                    description: errorMessage(err),
                    tone: "error",
                  }),
                )
            }
          >
            Acknowledge
          </Button>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[
          { label: "Inventory", to: "/commerce/inventory" },
          { label: "Alerts" },
        ]}
        title="Replenishment alerts"
        description="Low-stock alerts and replenishment suggestions from ATS thresholds."
        actions={
          <Button variant="secondary" onClick={() => void load()}>
            Refresh
          </Button>
        }
      />
      <DataTable columns={columns} rows={alerts} rowKey={(r) => r.id} loading={loading} />
      <section className="surface-panel space-y-2 p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Replenishment suggestions
        </h2>
        {suggestions.length === 0 ? (
          <p className="text-sm text-muted">No suggestions right now.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {suggestions.map((s, idx) => (
              <li key={idx} className="rounded border border-[var(--color-border)] px-3 py-2">
                {JSON.stringify(s)}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
