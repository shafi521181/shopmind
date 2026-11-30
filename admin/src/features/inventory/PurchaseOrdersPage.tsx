import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { toMinor, unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { formatMinor } from "@/lib/money";
import {
  cancelPurchaseOrder,
  createPurchaseOrder,
  createSupplier,
  getPurchaseOrder,
  listPurchaseOrders,
  listSuppliers,
  listWarehouses,
  lookupVariants,
  submitPurchaseOrder,
  type PurchaseOrder,
  type Supplier,
  type Warehouse,
} from "@/services/inventory";

export function PurchaseOrdersPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [variants, setVariants] = useState<
    Array<{ id: number; sku: string; name: string; product_name?: string | null }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<PurchaseOrder | null>(null);
  const [confirm, setConfirm] = useState<"submit" | "cancel" | null>(null);
  const [form, setForm] = useState({
    supplier_id: "",
    warehouse_id: "",
    product_variant_id: "",
    quantity_ordered: "1",
    unit_cost_major: "",
    supplier_name: "",
  });
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [po, s, w, v] = await Promise.all([
        listPurchaseOrders(),
        listSuppliers({ per_page: "100" }),
        listWarehouses(),
        lookupVariants(""),
      ]);
      setRows(unwrapList<PurchaseOrder>(po.data));
      setSuppliers(unwrapList<Supplier>(s.data));
      setWarehouses(unwrapList<Warehouse>(w.data));
      setVariants(unwrapList(v.data));
    } catch (err) {
      pushToast({ title: "PO load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const columns: Column<PurchaseOrder>[] = [
    {
      id: "id",
      header: "PO",
      sortable: true,
      sortValue: (r) => r.id,
      cell: (r) => (
        <button
          type="button"
          className="font-medium text-[var(--color-ai-violet)]"
          onClick={() =>
            void getPurchaseOrder(r.id)
              .then((res) => setSelected(res.data))
              .catch((err) =>
                pushToast({ title: "PO detail failed", description: errorMessage(err), tone: "error" }),
              )
          }
        >
          #{r.number ?? r.id}
        </button>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: (r) => <StatusBadge status={r.status} />,
    },
    {
      id: "supplier",
      header: "Supplier",
      cell: (r) => suppliers.find((s) => s.id === r.supplier_id)?.name ?? `#${r.supplier_id}`,
    },
    {
      id: "warehouse",
      header: "Warehouse",
      cell: (r) => warehouses.find((w) => w.id === r.warehouse_id)?.name ?? `#${r.warehouse_id}`,
    },
  ];

  async function createPo() {
    setBusy(true);
    try {
      let supplierId = form.supplier_id;
      if (!supplierId && form.supplier_name) {
        const s = await createSupplier({ name: form.supplier_name, status: "active" });
        supplierId = String(s.data.id);
      }
      const res = await createPurchaseOrder({
        supplier_id: Number(supplierId),
        warehouse_id: Number(form.warehouse_id),
        currency_code: "BDT",
        idempotency_key: `po-${Date.now()}`,
        lines: [
          {
            product_variant_id: Number(form.product_variant_id),
            quantity_ordered: Number(form.quantity_ordered),
            unit_cost_amount_minor: toMinor(form.unit_cost_major),
          },
        ],
      });
      setSelected(res.data);
      pushToast({ title: "PO created", tone: "success" });
      await load();
    } catch (err) {
      pushToast({ title: "PO create failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function run(action: "submit" | "cancel") {
    if (!selected) return;
    setConfirm(null);
    setBusy(true);
    try {
      const res =
        action === "submit"
          ? await submitPurchaseOrder(selected.id)
          : await cancelPurchaseOrder(selected.id);
      setSelected(res.data);
      pushToast({ title: `PO ${action}`, tone: "success" });
      await load();
    } catch (err) {
      pushToast({ title: `${action} failed`, description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[
          { label: "Inventory", to: "/commerce/inventory" },
          { label: "Purchase orders" },
        ]}
        title="Purchase orders"
        description="Procurement drafts: create, submit for fulfillment, or cancel."
      />
      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <Select
          label="Supplier"
          value={form.supplier_id}
          onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}
        >
          <option value="">Select or create below</option>
          {suppliers.map((s) => (
            <option key={s.id} value={String(s.id)}>
              {s.name}
            </option>
          ))}
        </Select>
        <Input
          label="New supplier name"
          value={form.supplier_name}
          onChange={(e) => setForm({ ...form, supplier_name: e.target.value })}
        />
        <Select
          label="Warehouse *"
          value={form.warehouse_id}
          onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })}
        >
          <option value="">Select warehouse…</option>
          {warehouses.map((w) => (
            <option key={w.id} value={String(w.id)}>
              {w.name}
            </option>
          ))}
        </Select>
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
          label="Qty ordered *"
          type="number"
          min={1}
          value={form.quantity_ordered}
          onChange={(e) => setForm({ ...form, quantity_ordered: e.target.value })}
        />
        <Input
          label="Unit cost (BDT) *"
          type="number"
          step="0.01"
          value={form.unit_cost_major}
          onChange={(e) => setForm({ ...form, unit_cost_major: e.target.value })}
        />
        <div className="md:col-span-3">
          <Button
            disabled={
              busy ||
              (!form.supplier_id && !form.supplier_name.trim()) ||
              !form.warehouse_id ||
              !form.product_variant_id ||
              !form.unit_cost_major
            }
            onClick={() => void createPo()}
          >
            Create PO
          </Button>
        </div>
      </div>
      <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} loading={loading} />
      {selected ? (
        <div className="surface-panel space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">PO #{selected.number ?? selected.id}</h2>
            <StatusBadge status={selected.status} />
            <Button disabled={busy} onClick={() => setConfirm("submit")}>
              Submit
            </Button>
            <Button variant="danger" disabled={busy} onClick={() => setConfirm("cancel")}>
              Cancel
            </Button>
          </div>
          <ul className="list-disc pl-5 text-sm">
            {(selected.lines ?? []).map((l) => (
              <li key={l.id}>
                Variant {l.product_variant_id}: ordered {l.quantity_ordered}
                {l.quantity_received != null ? `, received ${l.quantity_received}` : ""} ·{" "}
                {formatMinor(l.unit_cost_amount_minor)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <ConfirmDialog
        open={confirm != null}
        title={confirm === "submit" ? "Submit purchase order?" : "Cancel purchase order?"}
        message="Explicit status transition. Concurrent edits may conflict."
        confirmLabel="Confirm"
        danger={confirm === "cancel"}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void run(confirm!)}
      />
    </div>
  );
}
