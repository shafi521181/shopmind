import { useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { createGoodsReceipt, getPurchaseOrder } from "@/services/inventory";

export function GoodsReceiptsPage() {
  const { pushToast } = useUi();
  const [poId, setPoId] = useState("");
  const [lineId, setLineId] = useState("");
  const [qty, setQty] = useState("1");
  const [binId, setBinId] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [linesHint, setLinesHint] = useState("");

  async function loadPo() {
    if (!poId) return;
    try {
      const res = await getPurchaseOrder(poId);
      setWarehouseId(String(res.data.warehouse_id));
      const lines = res.data.lines ?? [];
      setLinesHint(
        lines
          .map(
            (l) =>
              `line ${l.id}: variant ${l.product_variant_id} ordered ${l.quantity_ordered} received ${l.quantity_received ?? 0}`,
          )
          .join(" · "),
      );
      if (lines[0]) setLineId(String(lines[0].id));
    } catch (err) {
      pushToast({ title: "PO load failed", description: errorMessage(err), tone: "error" });
    }
  }

  async function receive() {
    setConfirmOpen(false);
    setBusy(true);
    try {
      await createGoodsReceipt({
        purchase_order_id: Number(poId),
        warehouse_id: warehouseId ? Number(warehouseId) : undefined,
        idempotency_key: `grn-${Date.now()}`,
        lines: [
          {
            purchase_order_line_id: Number(lineId),
            quantity_received: Number(qty),
            warehouse_bin_id: binId ? Number(binId) : null,
          },
        ],
      });
      pushToast({ title: "Goods receipt posted", tone: "success" });
      await loadPo();
    } catch (err) {
      pushToast({ title: "GRN failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[
          { label: "Inventory", to: "/commerce/inventory" },
          { label: "Goods receiving" },
        ]}
        title="Goods receiving"
        description="Receive purchase order lines into warehouse bins."
      />
      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <Input label="Purchase order ID *" value={poId} onChange={(e) => setPoId(e.target.value)} />
        <div className="flex items-end">
          <Button variant="secondary" className="w-full" onClick={() => void loadPo()}>
            Load PO lines
          </Button>
        </div>
        <Input
          label="Warehouse ID"
          value={warehouseId}
          onChange={(e) => setWarehouseId(e.target.value)}
        />
        <Input
          label="PO line ID *"
          value={lineId}
          onChange={(e) => setLineId(e.target.value)}
        />
        <Input
          label="Qty received *"
          type="number"
          min={1}
          value={qty}
          onChange={(e) => setQty(e.target.value)}
        />
        <Input label="Bin ID" value={binId} onChange={(e) => setBinId(e.target.value)} />
        {linesHint ? (
          <p className="md:col-span-3 text-xs text-muted">{linesHint}</p>
        ) : null}
        <div className="md:col-span-3">
          <Button disabled={busy || !poId || !lineId} onClick={() => setConfirmOpen(true)}>
            Post goods receipt
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        title="Post goods receipt?"
        message="Receiving increases on-hand stock for the target warehouse/bin."
        confirmLabel="Receive"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void receive()}
      />
    </div>
  );
}
