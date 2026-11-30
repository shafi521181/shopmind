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
  createCycleCount,
  getCycleCount,
  listWarehouses,
  lookupVariants,
  postCycleCount,
  type CycleCount,
  type Warehouse,
} from "@/services/inventory";

export function CycleCountsPage() {
  const { pushToast } = useUi();
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [variants, setVariants] = useState<
    Array<{ id: number; sku: string; name: string; product_name?: string | null }>
  >([]);
  const [form, setForm] = useState({
    warehouse_id: "",
    product_variant_id: "",
    warehouse_bin_id: "",
    counted_quantity: "0",
  });
  const [count, setCount] = useState<CycleCount | null>(null);
  const [lookupId, setLookupId] = useState("");
  const [confirmPost, setConfirmPost] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void Promise.all([listWarehouses(), lookupVariants("")])
      .then(([wRes, vRes]) => {
        setWarehouses(unwrapList<Warehouse>(wRes.data));
        setVariants(unwrapList(vRes.data));
      })
      .catch(() => undefined);
  }, []);

  const selectedWarehouse = warehouses.find((w) => String(w.id) === form.warehouse_id);

  async function create() {
    setBusy(true);
    try {
      const res = await createCycleCount({
        warehouse_id: Number(form.warehouse_id),
        lines: [
          {
            product_variant_id: Number(form.product_variant_id),
            warehouse_bin_id: form.warehouse_bin_id ? Number(form.warehouse_bin_id) : null,
            counted_quantity: Number(form.counted_quantity),
          },
        ],
      });
      setCount(res.data);
      setLookupId(String(res.data.id));
      pushToast({ title: "Cycle count created", tone: "success" });
    } catch (err) {
      pushToast({ title: "Create failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function load() {
    if (!lookupId) return;
    setBusy(true);
    try {
      const res = await getCycleCount(lookupId);
      setCount(res.data);
    } catch (err) {
      pushToast({ title: "Load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function post() {
    const id = count?.id ?? Number(lookupId);
    if (!id) return;
    setConfirmPost(false);
    setBusy(true);
    try {
      const res = await postCycleCount(id);
      setCount(res.data);
      pushToast({ title: "Cycle count posted", tone: "success" });
    } catch (err) {
      pushToast({ title: "Post failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[
          { label: "Inventory", to: "/commerce/inventory" },
          { label: "Cycle counts" },
        ]}
        title="Cycle counts"
        description="Record physical counts, then post variances as adjustments."
      />
      <div className="surface-panel grid gap-3 p-4 md:grid-cols-2">
        <Select
          label="Warehouse *"
          value={form.warehouse_id}
          onChange={(e) => setForm({ ...form, warehouse_id: e.target.value, warehouse_bin_id: "" })}
        >
          <option value="">Select warehouse…</option>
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
        <Select
          label="Bin (optional)"
          value={form.warehouse_bin_id}
          onChange={(e) => setForm({ ...form, warehouse_bin_id: e.target.value })}
        >
          <option value="">Any / Default bin</option>
          {(selectedWarehouse?.bins ?? []).map((b) => (
            <option key={b.id} value={String(b.id)}>
              {b.code} {b.name ? `· ${b.name}` : ""}
            </option>
          ))}
        </Select>
        <Input
          label="Counted quantity *"
          type="number"
          min={0}
          value={form.counted_quantity}
          onChange={(e) => setForm({ ...form, counted_quantity: e.target.value })}
        />
        <div className="md:col-span-2">
          <Button
            disabled={busy || !form.warehouse_id || !form.product_variant_id}
            onClick={() => void create()}
          >
            Create cycle count
          </Button>
        </div>
      </div>
      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <Input label="Cycle count ID" value={lookupId} onChange={(e) => setLookupId(e.target.value)} />
        <div className="flex items-end gap-2 md:col-span-2">
          <Button variant="secondary" disabled={busy} onClick={() => void load()}>
            Load
          </Button>
          <Button disabled={busy} onClick={() => setConfirmPost(true)}>
            Post variances
          </Button>
        </div>
      </div>
      {count ? (
        <div className="surface-panel space-y-2 p-4 text-sm">
          <div className="flex items-center gap-2">
            Count #{count.id} <StatusBadge status={count.status} />
          </div>
          <ul className="list-disc pl-5">
            {(count.lines ?? []).map((l) => (
              <li key={l.id}>
                Variant {l.product_variant_id}: counted {l.counted_quantity}
                {l.system_quantity != null ? `, system ${l.system_quantity}` : ""}
                {l.variance != null ? `, variance ${l.variance}` : ""}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <ConfirmDialog
        open={confirmPost}
        title="Post cycle count?"
        message="Posting applies variance adjustments to inventory balances."
        confirmLabel="Post"
        onCancel={() => setConfirmPost(false)}
        onConfirm={() => void post()}
      />
    </div>
  );
}
