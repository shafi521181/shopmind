import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import {
  cancelTransfer,
  createTransfer,
  getTransfer,
  listWarehouses,
  lookupVariants,
  receiveTransfer,
  shipTransfer,
  type StockTransfer,
  type Warehouse,
} from "@/services/inventory";

export function TransfersPage() {
  const { pushToast } = useUi();
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [variants, setVariants] = useState<
    Array<{ id: number; sku: string; name: string; product_name?: string | null }>
  >([]);
  const [form, setForm] = useState({
    from_warehouse_id: "",
    to_warehouse_id: "",
    product_variant_id: "",
    quantity_sent: "1",
    notes: "",
  });
  const [transfer, setTransfer] = useState<StockTransfer | null>(null);
  const [lookupId, setLookupId] = useState("");
  const [confirm, setConfirm] = useState<"ship" | "receive" | "cancel" | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void Promise.all([listWarehouses(), lookupVariants("")])
      .then(([wRes, vRes]) => {
        setWarehouses(unwrapList<Warehouse>(wRes.data));
        setVariants(unwrapList(vRes.data));
      })
      .catch(() => undefined);
  }, []);

  async function create() {
    setBusy(true);
    try {
      const res = await createTransfer({
        from_warehouse_id: Number(form.from_warehouse_id),
        to_warehouse_id: Number(form.to_warehouse_id),
        notes: form.notes || undefined,
        idempotency_key: `xfer-${Date.now()}`,
        lines: [
          {
            product_variant_id: Number(form.product_variant_id),
            quantity_sent: Number(form.quantity_sent),
          },
        ],
      });
      setTransfer(res.data);
      setLookupId(String(res.data.id));
      pushToast({ title: "Transfer created", tone: "success" });
    } catch (err) {
      pushToast({ title: "Transfer create failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function load() {
    if (!lookupId) return;
    setBusy(true);
    try {
      const res = await getTransfer(lookupId);
      setTransfer(res.data);
    } catch (err) {
      pushToast({ title: "Transfer load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function run(action: "ship" | "receive" | "cancel") {
    const id = transfer?.id ?? Number(lookupId);
    if (!id) return;
    setConfirm(null);
    setBusy(true);
    try {
      const res =
        action === "ship"
          ? await shipTransfer(id)
          : action === "receive"
            ? await receiveTransfer(id)
            : await cancelTransfer(id);
      setTransfer(res.data);
      pushToast({ title: `Transfer ${action}`, tone: "success" });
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
          { label: "Transfers" },
        ]}
        title="Stock transfers"
        description="Move stock between warehouses: create → ship → receive, or cancel."
      />
      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <Select
          label="From warehouse *"
          value={form.from_warehouse_id}
          onChange={(e) => setForm({ ...form, from_warehouse_id: e.target.value })}
        >
          <option value="">Select source…</option>
          {warehouses.map((w) => (
            <option key={w.id} value={String(w.id)}>
              {w.name} ({w.code})
            </option>
          ))}
        </Select>
        <Select
          label="To warehouse *"
          value={form.to_warehouse_id}
          onChange={(e) => setForm({ ...form, to_warehouse_id: e.target.value })}
        >
          <option value="">Select destination…</option>
          {warehouses.map((w) => (
            <option key={w.id} value={String(w.id)}>
              {w.name} ({w.code})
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
          label="Qty sent *"
          type="number"
          min={1}
          value={form.quantity_sent}
          onChange={(e) => setForm({ ...form, quantity_sent: e.target.value })}
        />
        <Input
          label="Notes"
          className="md:col-span-2"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
        <div className="md:col-span-3">
          <Button
            disabled={
              busy ||
              !form.from_warehouse_id ||
              !form.to_warehouse_id ||
              !form.product_variant_id
            }
            onClick={() => void create()}
          >
            Create transfer
          </Button>
        </div>
      </div>
      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <Input label="Transfer ID" value={lookupId} onChange={(e) => setLookupId(e.target.value)} />
        <div className="flex items-end gap-2 md:col-span-2">
          <Button variant="secondary" disabled={busy} onClick={() => void load()}>
            Load
          </Button>
          <Button disabled={busy} onClick={() => setConfirm("ship")}>
            Ship
          </Button>
          <Button disabled={busy} onClick={() => setConfirm("receive")}>
            Receive
          </Button>
          <Button variant="danger" disabled={busy} onClick={() => setConfirm("cancel")}>
            Cancel
          </Button>
        </div>
      </div>
      {transfer ? (
        <div className="surface-panel space-y-2 p-4 text-sm">
          <div className="flex items-center gap-2">
            Transfer #{transfer.id} <StatusBadge status={transfer.status} />
          </div>
          <p>
            {warehouses.find((w) => w.id === transfer.from_warehouse_id)?.name ??
              transfer.from_warehouse_id}{" "}
            →{" "}
            {warehouses.find((w) => w.id === transfer.to_warehouse_id)?.name ??
              transfer.to_warehouse_id}
          </p>
          <ul className="list-disc pl-5">
            {(transfer.lines ?? []).map((l) => (
              <li key={l.id}>
                Variant {l.product_variant_id}: sent {l.quantity_sent}
                {l.quantity_received != null ? `, received ${l.quantity_received}` : ""}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <ConfirmDialog
        open={confirm != null}
        title={`Confirm ${confirm}?`}
        message="Transfer status transitions are explicit and may conflict if already advanced."
        confirmLabel="Confirm"
        danger={confirm === "cancel"}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void run(confirm!)}
      />
    </div>
  );
}
