import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import {
  approveAdjustment,
  createAdjustment,
  listAdjustments,
  listWarehouses,
  lookupVariants,
  rejectAdjustment,
  type InventoryAdjustment,
  type Warehouse,
} from "@/services/inventory";

export function AdjustmentsPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canApprove = hasPermission("inventory.approve");
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [variants, setVariants] = useState<Array<{ id: number; sku: string; name: string; product_name?: string | null }>>([]);
  const [variantQuery, setVariantQuery] = useState("");
  const [rows, setRows] = useState<InventoryAdjustment[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    warehouse_id: "",
    product_variant_id: "",
    warehouse_bin_id: "",
    quantity_delta: "",
    classification: "on_hand",
    reason_code: "cycle_count",
    notes: "",
  });
  const [confirm, setConfirm] = useState<{ id: number; action: "approve" | "reject" } | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [adj, w, v] = await Promise.all([
        listAdjustments(),
        listWarehouses(),
        lookupVariants(variantQuery),
      ]);
      setRows(unwrapList<InventoryAdjustment>(adj.data));
      const wList = unwrapList<Warehouse>(w.data);
      setWarehouses(wList);
      if (!form.warehouse_id && wList[0]) {
        setForm((p) => ({ ...p, warehouse_id: String(wList[0]?.id ?? "") }));
      }
      setVariants(unwrapList(v.data));
    } catch (err) {
      pushToast({ title: "Load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function searchVariants(q: string) {
    setVariantQuery(q);
    try {
      const res = await lookupVariants(q);
      setVariants(unwrapList(res.data));
    } catch {
      /* ignore */
    }
  }

  async function submit() {
    setBusy(true);
    try {
      const res = await createAdjustment({
        warehouse_id: Number(form.warehouse_id),
        product_variant_id: Number(form.product_variant_id),
        warehouse_bin_id: form.warehouse_bin_id ? Number(form.warehouse_bin_id) : null,
        quantity_delta: Number(form.quantity_delta),
        classification: form.classification,
        reason_code: form.reason_code,
        notes: form.notes || undefined,
        idempotency_key: `adj-${Date.now()}`,
      });
      pushToast({
        title: res.data.status === "pending_approval" ? "Awaiting approval" : "Adjustment posted",
        description: `Adjustment #${res.data.id}`,
        tone: "success",
      });
      setForm((p) => ({ ...p, quantity_delta: "", notes: "" }));
      await load();
    } catch (err) {
      pushToast({ title: "Adjustment failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function resolve(target: { id: number; action: "approve" | "reject" }) {
    setConfirm(null);
    setBusy(true);
    try {
      if (target.action === "approve") await approveAdjustment(target.id);
      else await rejectAdjustment(target.id);
      pushToast({ title: `Adjustment ${target.action}d`, tone: "success" });
      await load();
    } catch (err) {
      pushToast({ title: `${target.action} failed`, description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<InventoryAdjustment>[] = [
    { id: "id", header: "#", cell: (r) => `#${r.id}` },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    {
      id: "variant",
      header: "Variant",
      cell: (r) => (r as InventoryAdjustment & { variant?: { sku?: string } }).variant?.sku ?? r.product_variant_id,
    },
    {
      id: "warehouse",
      header: "Warehouse",
      cell: (r) => (r as InventoryAdjustment & { warehouse?: { name?: string } }).warehouse?.name ?? r.warehouse_id,
    },
    { id: "delta", header: "Delta", cell: (r) => r.quantity_delta },
    { id: "reason", header: "Reason", cell: (r) => r.reason_code ?? "—" },
    {
      id: "actions",
      header: "Actions",
      cell: (r) =>
        canApprove && r.status === "pending_approval" ? (
          <div className="flex gap-1">
            <Button
              variant="secondary"
              className="!px-2 !py-1 text-xs"
              onClick={() => setConfirm({ id: r.id, action: "approve" })}
            >
              Approve
            </Button>
            <Button
              variant="danger"
              className="!px-2 !py-1 text-xs"
              onClick={() => setConfirm({ id: r.id, action: "reject" })}
            >
              Reject
            </Button>
          </div>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Inventory", to: "/commerce/inventory" }, { label: "Adjustments" }]}
        title="Stock adjustments"
        description="Authoritative inventory adjustments with approval threshold and audit trail."
      />

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <Select
          label="Warehouse *"
          value={form.warehouse_id}
          onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })}
        >
          <option value="">Select warehouse…</option>
          {warehouses.map((w) => (
            <option key={w.id} value={String(w.id)}>
              {w.name} ({w.code})
            </option>
          ))}
        </Select>
        <Input
          label="Search SKU / product"
          value={variantQuery}
          onChange={(e) => void searchVariants(e.target.value)}
          placeholder="Filter variant dropdown..."
        />
        <Select
          label="Product variant *"
          value={form.product_variant_id}
          onChange={(e) => setForm({ ...form, product_variant_id: e.target.value })}
        >
          <option value="">Select variant…</option>
          {variants.map((v) => (
            <option key={v.id} value={String(v.id)}>
              {v.sku} — {v.product_name ?? v.name}
            </option>
          ))}
        </Select>
        <Input
          label="Quantity delta *"
          type="number"
          hint="Non-zero integer; negative cannot drop below 0"
          value={form.quantity_delta}
          onChange={(e) => setForm({ ...form, quantity_delta: e.target.value })}
        />
        <Select
          label="Classification"
          value={form.classification}
          onChange={(e) => setForm({ ...form, classification: e.target.value })}
        >
          <option value="on_hand">On hand</option>
          <option value="damaged">Damaged</option>
          <option value="quarantine">Quarantine</option>
          <option value="blocked">Blocked</option>
        </Select>
        <Select
          label="Reason code *"
          value={form.reason_code}
          onChange={(e) => setForm({ ...form, reason_code: e.target.value })}
        >
          <option value="cycle_count">Cycle count</option>
          <option value="receiving_correction">Receiving correction</option>
          <option value="damage">Damage</option>
          <option value="shrinkage">Shrinkage</option>
          <option value="opening_stock">Opening stock</option>
        </Select>
        <Input
          label="Notes"
          className="md:col-span-3"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
        <div className="md:col-span-3">
          <Button
            disabled={busy || !form.warehouse_id || !form.product_variant_id || !form.quantity_delta}
            onClick={() => void submit()}
          >
            Submit adjustment
          </Button>
        </div>
      </div>

      <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} loading={loading} />

      <ConfirmDialog
        open={confirm != null}
        title={confirm?.action === "approve" ? "Approve adjustment?" : "Reject adjustment?"}
        message="Posts or rejects a pending inventory adjustment."
        confirmLabel={confirm?.action === "approve" ? "Approve" : "Reject"}
        danger={confirm?.action === "reject"}
        onCancel={() => setConfirm(null)}
        onConfirm={() => confirm && void resolve(confirm)}
      />
    </div>
  );
}
