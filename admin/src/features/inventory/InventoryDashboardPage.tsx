import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { Spinner } from "@/components/ui/Spinner";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { formatCount } from "@/lib/money";
import {
  listAlerts,
  listBalances,
  listPurchaseOrders,
  listReplenishment,
  listWarehouses,
  type InventoryAlert,
  type InventoryBalance,
  type PurchaseOrder,
  type Warehouse,
} from "@/services/inventory";

export function InventoryDashboardPage() {
  const { pushToast } = useUi();
  const [loading, setLoading] = useState(true);
  const [warehouses, setWarehouses] = useState(0);
  const [balances, setBalances] = useState(0);
  const [alerts, setAlerts] = useState(0);
  const [openPos, setOpenPos] = useState(0);
  const [replenishment, setReplenishment] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const [w, b, a, po, r] = await Promise.all([
          listWarehouses(),
          listBalances(),
          listAlerts({ status: "open" }),
          listPurchaseOrders(),
          listReplenishment(),
        ]);
        if (cancelled) return;
        setWarehouses(unwrapList<Warehouse>(w.data).length);
        setBalances(unwrapList<InventoryBalance>(b.data).length);
        setAlerts(unwrapList<InventoryAlert>(a.data).length);
        setOpenPos(
          unwrapList<PurchaseOrder>(po.data).filter((p) => !["cancelled", "received", "closed"].includes(p.status))
            .length,
        );
        setReplenishment(unwrapList(r.data).length);
      } catch (err) {
        pushToast({ title: "Inventory dashboard failed", description: errorMessage(err), tone: "error" });
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pushToast]);

  if (loading) {
    return (
      <div className="surface-panel p-6">
        <Spinner label="Loading inventory…" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Commerce" }, { label: "Inventory" }]}
        title="Inventory dashboard"
        description="Operational snapshot of warehouses, ATS balances, replenishment, and open procurement."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard label="Warehouses" value={formatCount(warehouses)} />
        <KpiCard label="SKU balances" value={formatCount(balances)} />
        <KpiCard label="Open alerts" value={formatCount(alerts)} />
        <KpiCard label="Open POs" value={formatCount(openPos)} />
        <KpiCard label="Replenishment SKUs" value={formatCount(replenishment)} />
      </div>
      <div className="surface-panel grid gap-2 p-4 text-sm md:grid-cols-2">
        <Link className="text-[var(--color-ai-violet)]" to="/commerce/inventory/stock">
          Review SKU stock views →
        </Link>
        <Link className="text-[var(--color-ai-violet)]" to="/commerce/inventory/alerts">
          Acknowledge replenishment alerts →
        </Link>
        <Link className="text-[var(--color-ai-violet)]" to="/commerce/inventory/purchase-orders">
          Manage purchase orders →
        </Link>
        <Link className="text-[var(--color-ai-violet)]" to="/commerce/inventory/adjustments">
          Request stock adjustments →
        </Link>
      </div>
    </div>
  );
}
