import { useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import {
  convertReservation,
  createReservation,
  expireReservations,
  releaseReservation,
  type InventoryReservation,
} from "@/services/inventory";

export function ReservationsPage() {
  const { pushToast } = useUi();
  const [form, setForm] = useState({
    warehouse_id: "",
    product_variant_id: "",
    quantity: "1",
    owner_type: "order",
    owner_id: "",
  });
  const [last, setLast] = useState<InventoryReservation | null>(null);
  const [actionId, setActionId] = useState("");
  const [confirm, setConfirm] = useState<"release" | "convert" | null>(null);
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    try {
      const res = await createReservation({
        warehouse_id: Number(form.warehouse_id),
        product_variant_id: Number(form.product_variant_id),
        quantity: Number(form.quantity),
        owner_type: form.owner_type,
        owner_id: Number(form.owner_id),
        idempotency_key: `res-${Date.now()}`,
      });
      setLast(res.data);
      pushToast({ title: "Reservation created", tone: "success" });
    } catch (err) {
      pushToast({ title: "Reservation failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function run(action: "release" | "convert") {
    const id = actionId || (last?.id != null ? String(last.id) : "");
    if (!id) return;
    setConfirm(null);
    setBusy(true);
    try {
      const res = action === "release" ? await releaseReservation(id) : await convertReservation(id);
      setLast(res.data);
      pushToast({ title: `Reservation ${action}d`, tone: "success" });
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
          { label: "Reservations" },
        ]}
        title="Reservations"
        description="Hold stock for carts, checkouts, or orders; release, convert, or expire due holds."
        actions={
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() =>
              void expireReservations()
                .then((res) =>
                  pushToast({
                    title: "Expire due complete",
                    description: `${res.data.expired} released`,
                    tone: "success",
                  }),
                )
                .catch((err) =>
                  pushToast({ title: "Expire failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Expire due
          </Button>
        }
      />
      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <Input
          label="Warehouse ID *"
          value={form.warehouse_id}
          onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })}
        />
        <Input
          label="Variant ID *"
          value={form.product_variant_id}
          onChange={(e) => setForm({ ...form, product_variant_id: e.target.value })}
        />
        <Input
          label="Quantity *"
          type="number"
          min={1}
          value={form.quantity}
          onChange={(e) => setForm({ ...form, quantity: e.target.value })}
        />
        <Select
          label="Owner type"
          value={form.owner_type}
          onChange={(e) => setForm({ ...form, owner_type: e.target.value })}
        >
          <option value="cart">Cart</option>
          <option value="checkout">Checkout</option>
          <option value="order">Order</option>
        </Select>
        <Input
          label="Owner ID *"
          value={form.owner_id}
          onChange={(e) => setForm({ ...form, owner_id: e.target.value })}
        />
        <div className="flex items-end">
          <Button className="w-full" disabled={busy} onClick={() => void create()}>
            Reserve
          </Button>
        </div>
      </div>
      {last ? (
        <div className="surface-panel flex flex-wrap items-center gap-2 p-4 text-sm">
          Reservation #{last.id} <StatusBadge status={last.status} /> qty {last.quantity}
        </div>
      ) : null}
      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <Input
          label="Reservation ID"
          value={actionId}
          onChange={(e) => setActionId(e.target.value)}
        />
        <div className="flex items-end gap-2 md:col-span-2">
          <Button disabled={busy} onClick={() => setConfirm("release")}>
            Release
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => setConfirm("convert")}>
            Convert to fulfillment
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirm != null}
        title={confirm === "release" ? "Release reservation?" : "Convert reservation?"}
        message="Confirm this inventory hold change. Concurrent updates may return 409."
        confirmLabel="Confirm"
        onCancel={() => setConfirm(null)}
        onConfirm={() => void run(confirm!)}
      />
    </div>
  );
}
