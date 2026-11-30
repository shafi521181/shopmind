import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Drawer } from "@/components/ui/Drawer";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { formatMinor } from "@/lib/money";
import { OrderRiskPanel } from "@/features/orders/OrderRiskPanel";
import {
  addOrderNote,
  allocateOrder,
  approveRefund,
  authorizeReturn,
  cancelOrder,
  collectCod,
  completePick,
  confirmOrder,
  createPickTask,
  createReturn,
  deliverShipment,
  dispatchShipment,
  executeRefund,
  getCodOrder,
  getOrder,
  getPackingSlip,
  getReturn,
  inspectReturn,
  packOrder,
  receiveReturn,
  reconcilePaymentAttempt,
  registerShipment,
  restockDecision,
  reverseAllocation,
  reverseCod,
  shipmentException,
  startPick,
  syncShipmentTracking,
  updatePaymentStatus,
  type CodCollection,
  type ProductReturn,
  type StaffOrder,
} from "@/services/orders";

type ConfirmKind =
  | "cancel"
  | "confirm-order"
  | "allocate"
  | "collect"
  | "reverse-cod"
  | "pick"
  | "pack"
  | "dispatch"
  | "deliver"
  | "payment"
  | "return"
  | "authorize"
  | "receive"
  | "inspect"
  | "restock"
  | "dispose"
  | "approve-refund"
  | "execute-refund"
  | "reverse"
  | null;

export function OrderDetailPage() {
  const { orderNumber = "" } = useParams();
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManagePayment = hasPermission("finance.manage");

  const [order, setOrder] = useState<StaffOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmKind>(null);
  const [paymentStatus, setPaymentStatus] = useState("paid");
  const [paymentNote, setPaymentNote] = useState("");
  const [cancelReason, setCancelReason] = useState("admin_cancel");
  const [carrier, setCarrier] = useState("pathao");
  const [exceptionCode, setExceptionCode] = useState("delivery_failed");
  const [returnId, setReturnId] = useState("");
  const [activeReturn, setActiveReturn] = useState<ProductReturn | null>(null);
  const [reverseAllocationId, setReverseAllocationId] = useState("");
  const [dispatchShipmentId, setDispatchShipmentId] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [packingSlip, setPackingSlip] = useState<Record<string, unknown> | null>(null);
  const [codInfo, setCodInfo] = useState<CodCollection | null>(null);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [packageWeight, setPackageWeight] = useState("");
  const [codAmount, setCodAmount] = useState("");
  const [courierRef, setCourierRef] = useState("");
  const [codReverseReason, setCodReverseReason] = useState("");
  const [pickQty, setPickQty] = useState<Record<number, string>>({});

  const load = useCallback(async () => {
    if (!orderNumber) return;
    setLoading(true);
    try {
      const res = await getOrder(orderNumber);
      setOrder(res.data);
      const shipments = res.data.shipments ?? [];
      if (shipments[0]) setDispatchShipmentId(String(shipments[0].id));
      const allocations = res.data.allocations ?? [];
      if (allocations[0]) setReverseAllocationId(String(allocations[0].id));
      const returns = res.data.returns ?? [];
      if (returns[0] && !returnId) {
        setReturnId(String(returns[0].id));
        setActiveReturn(returns[0]);
      }
      if (res.data.payment_method_code === "cod") {
        void getCodOrder(orderNumber)
          .then((c) => {
            setCodInfo(c.data);
            const due = Math.max(0, c.data.amount_due_minor - c.data.amount_collected_minor);
            setCodAmount(String(due));
          })
          .catch(() => undefined);
      }
    } catch (err) {
      pushToast({ title: "Order load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderNumber, pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const pickTasks = order?.pick_tasks ?? order?.pickTasks ?? [];
  const activePick = pickTasks.find((task) => task.status === "open" || task.status === "in_progress");
  const completedPick = pickTasks.find((task) => task.status === "completed");
  const packedShipment = (order?.shipments ?? []).find((shipment) => shipment.status === "packed");
  const dispatchedShipment = (order?.shipments ?? []).find((shipment) =>
    shipment.status === "shipped" || shipment.status === "in_transit" || shipment.status === "delivered",
  );

  async function runConfirmed() {
    if (!orderNumber || !confirm) return;
    const kind = confirm;
    setConfirm(null);
    setBusy(true);
    try {
      switch (kind) {
        case "cancel":
          await cancelOrder(orderNumber, cancelReason);
          pushToast({ title: "Order cancelled", tone: "success" });
          break;
        case "confirm-order":
          await confirmOrder(orderNumber);
          pushToast({ title: "Order confirmed", tone: "success" });
          break;
        case "allocate":
          await allocateOrder(orderNumber);
          pushToast({ title: "Stock allocated", tone: "success" });
          break;
        case "collect": {
          if (!codInfo) throw new Error("COD collection is not loaded");
          const amount = Number(codAmount);
          if (!Number.isInteger(amount) || amount < 1) throw new Error("Enter the amount received in minor units");
          await collectCod(codInfo.id, amount, courierRef || undefined);
          pushToast({ title: "Test COD collection recorded", tone: "success" });
          break;
        }
        case "reverse-cod": {
          if (!codInfo) throw new Error("COD collection is not loaded");
          if (!codReverseReason.trim()) throw new Error("A reversal reason is required");
          await reverseCod(codInfo.id, codReverseReason.trim());
          pushToast({ title: "COD collection reversed", tone: "success" });
          break;
        }
        case "pick":
          await createPickTask(orderNumber);
          pushToast({ title: "Pick task created", tone: "success" });
          break;
        case "pack": {
          const task = pickTasks.find((t) => t.status === "completed");
          if (!task) throw new Error("Complete a pick task first");
          const items = (task.lines ?? [])
            .map((line) => ({
              order_item_id: line.order_item_id ?? 0,
              quantity: line.quantity_picked ?? 0,
            }))
            .filter((line) => line.order_item_id > 0 && line.quantity > 0);
          if (!items.length) throw new Error("No picked quantities to pack");
          const weight = packageWeight.trim() === "" ? undefined : Number(packageWeight);
          await packOrder(orderNumber, {
            pick_task_id: task.id,
            carrier_code: carrier || null,
            packages: [
              {
                package_code: `PKG-${orderNumber}`,
                ...(weight !== undefined ? { weight_grams: weight } : {}),
                items,
              },
            ],
          });
          pushToast({ title: "Order packed", tone: "success" });
          break;
        }
        case "dispatch":
          if (!dispatchShipmentId) throw new Error("Select a shipment");
          await dispatchShipment(dispatchShipmentId, {
            trackingNumber: trackingNumber.trim() || undefined,
          });
          pushToast({ title: "Shipment dispatched", tone: "success" });
          break;
        case "deliver":
          if (!dispatchShipmentId) throw new Error("Select a shipment");
          await deliverShipment(dispatchShipmentId, "Delivery confirmed in Admin");
          pushToast({ title: "Delivery confirmed", tone: "success" });
          break;
        case "payment":
          await updatePaymentStatus(orderNumber, paymentStatus, paymentNote || "Admin verified payment update");
          pushToast({ title: "Payment status updated", tone: "success" });
          break;
        case "return": {
          const items = (order?.items ?? []).slice(0, 1).map((i) => ({
            order_item_id: i.id,
            quantity: 1,
          }));
          if (!items.length) throw new Error("No order items");
          const res = await createReturn({
            order_number: orderNumber,
            reason_code: "admin_return",
            items,
          });
          setReturnId(String(res.data.id));
          setActiveReturn(res.data);
          pushToast({ title: "Return requested", description: `#${res.data.id}`, tone: "success" });
          break;
        }
        case "authorize":
          setActiveReturn((await authorizeReturn(returnId)).data);
          pushToast({ title: "Return authorized", tone: "success" });
          break;
        case "receive":
          setActiveReturn((await receiveReturn(returnId)).data);
          pushToast({ title: "Return received", tone: "success" });
          break;
        case "inspect": {
          const ret = activeReturn ?? (await getReturn(returnId)).data;
          const inspections = (ret.items ?? []).map((i) => ({
            return_item_id: i.id,
            result: "pass",
            notes: "Admin inspection pass",
          }));
          if (!inspections.length) {
            inspections.push({ return_item_id: undefined as unknown as number, result: "pass", notes: "pass" });
          }
          setActiveReturn((await inspectReturn(returnId, inspections)).data);
          pushToast({ title: "Inspection recorded", tone: "success" });
          break;
        }
        case "restock":
          setActiveReturn((await restockDecision(returnId, "restock")).data);
          pushToast({ title: "Restock decision saved", tone: "success" });
          break;
        case "dispose":
          setActiveReturn((await restockDecision(returnId, "dispose")).data);
          pushToast({ title: "Dispose decision saved", tone: "success" });
          break;
        case "approve-refund":
          setActiveReturn((await approveRefund(returnId)).data);
          pushToast({ title: "Refund approved", tone: "success" });
          break;
        case "execute-refund":
          await executeRefund(returnId, { idempotency_key: `refund-${returnId}-${Date.now()}` });
          pushToast({ title: "Refund executed", tone: "success" });
          if (returnId) setActiveReturn((await getReturn(returnId)).data);
          break;
        case "reverse":
          if (!reverseAllocationId) throw new Error("Allocation ID required");
          await reverseAllocation(reverseAllocationId);
          pushToast({ title: "Allocation reversed", tone: "success" });
          break;
      }
      await load();
    } catch (err) {
      pushToast({ title: "Action failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function completeLatestPick() {
    const task = pickTasks.find((t) => t.status === "open" || t.status === "in_progress") ?? pickTasks[0];
    if (!task) {
      pushToast({ title: "No pick task", tone: "error" });
      return;
    }
    setBusy(true);
    try {
      const picks = (task.lines ?? []).map((l) => ({
        pick_task_line_id: l.id,
        quantity_picked: Number(pickQty[l.id] ?? l.quantity_requested ?? 0),
      }));
      if (!picks.length) throw new Error("Pick task has no lines");
      await completePick(task.id, picks);
      pushToast({ title: "Pick completed", tone: "success" });
      await load();
    } catch (err) {
      pushToast({ title: "Complete pick failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function recordException() {
    if (!dispatchShipmentId) return;
    setBusy(true);
    try {
      await shipmentException(dispatchShipmentId, exceptionCode, "Admin exception");
      pushToast({ title: "Exception recorded", tone: "success" });
      await load();
    } catch (err) {
      pushToast({ title: "Exception failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="surface-panel p-6">
        <Spinner label="Loading order workspace…" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="surface-panel p-6 text-sm">
        Order not found. <Link to="/commerce/orders">Back</Link>
      </div>
    );
  }

  const shippingAddr = order.shipping_address as Record<string, string> | null | undefined;

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[
          { label: "Orders", to: "/commerce/orders" },
          { label: order.order_number },
        ]}
        title={`Order ${order.order_number}`}
        description="Pricing breakdown, customer details, fulfillment, shipments, notes, and returns."
        actions={
          <>
            <StatusBadge status={order.status} />
            <StatusBadge status={order.payment_status} />
            <StatusBadge status={order.fulfillment_status ?? "—"} />
            <Button
              variant="secondary"
              onClick={() =>
                void getPackingSlip(order.order_number)
                  .then((res) => setPackingSlip(res.data))
                  .catch((err) =>
                    pushToast({ title: "Packing slip failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Packing slip / invoice
            </Button>
          </>
        }
      />

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="surface-panel space-y-1 p-4 text-sm">
          <p className="text-xs font-semibold uppercase text-muted">Customer</p>
          {order.customer ? (
            <>
              <Link className="font-semibold text-[var(--color-primary)] hover:underline" to={`/customers/${order.customer.id}`}>
                {order.customer.name ?? order.customer.email}
              </Link>
              <p className="text-muted">{order.customer.email}</p>
            </>
          ) : (
            <p>{order.guest_email ?? "Guest customer"}</p>
          )}
          <p className="text-xs text-muted">Channel: {order.channel ?? "storefront"}</p>
          {order.customer_note ? (
            <p className="mt-2 rounded bg-[var(--color-canvas)] p-2 text-xs">Note: {order.customer_note}</p>
          ) : null}
        </div>

        <div className="surface-panel space-y-1 p-4 text-sm">
          <p className="text-xs font-semibold uppercase text-muted">Shipping address</p>
          {shippingAddr ? (
            <>
              <p className="font-medium">{shippingAddr.name}</p>
              <p className="text-muted">{shippingAddr.phone}</p>
              <p>{shippingAddr.line1}</p>
              <p className="text-muted">
                {[shippingAddr.area, shippingAddr.district, shippingAddr.division].filter(Boolean).join(", ")}
              </p>
            </>
          ) : (
            <p className="text-muted">No shipping address snapshot.</p>
          )}
          <p className="text-xs text-muted">Method: {order.shipping_method_code ?? "standard"}</p>
        </div>

        <div className="surface-panel space-y-1 p-4 text-sm">
          <p className="text-xs font-semibold uppercase text-muted">Pricing breakdown</p>
          <div className="flex justify-between">
            <span className="text-muted">Subtotal</span>
            <span>{formatMinor(order.totals?.subtotal_amount_minor, order.currency_code ?? "BDT")}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Discount {order.coupon_code ? `(${order.coupon_code})` : ""}</span>
            <span>-{formatMinor(order.totals?.discount_amount_minor ?? 0, order.currency_code ?? "BDT")}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Shipping</span>
            <span>{formatMinor(order.totals?.shipping_amount_minor ?? 0, order.currency_code ?? "BDT")}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Tax</span>
            <span>{formatMinor(order.totals?.tax_amount_minor ?? 0, order.currency_code ?? "BDT")}</span>
          </div>
          <div className="flex justify-between border-t border-[var(--color-border)] pt-1 font-semibold">
            <span>Total</span>
            <span>{formatMinor(order.total_amount_minor ?? order.totals?.total_amount_minor, order.currency_code ?? "BDT")}</span>
          </div>
          <p className="text-xs text-muted">
            Placed: {order.placed_at ? new Date(order.placed_at).toLocaleString() : "—"}
          </p>
        </div>
      </section>

      <OrderRiskPanel orderNumber={order.order_number} />

      <section className="surface-panel space-y-2 p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Line items</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted">
              <tr>
                <th className="py-2">SKU</th>
                <th>Name</th>
                <th>Qty</th>
                <th>Allocated</th>
                <th>Shipped</th>
                <th>Unit</th>
                <th>Line total</th>
              </tr>
            </thead>
            <tbody>
              {(order.items ?? []).map((i) => (
                <tr key={i.id} className="border-t border-[var(--color-border)]">
                  <td className="py-2 font-mono text-xs">{i.sku ?? i.id}</td>
                  <td>{i.name ?? "—"}</td>
                  <td>{i.quantity}</td>
                  <td>{i.quantity_allocated ?? 0}</td>
                  <td>{i.quantity_shipped ?? 0}</td>
                  <td>{formatMinor(i.unit_price_amount_minor, order.currency_code ?? "BDT")}</td>
                  <td>{formatMinor(i.line_total_amount_minor, order.currency_code ?? "BDT")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="surface-panel space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Payment & COD</h2>
          <span className="text-xs text-muted">Method: {order.payment_method_code ?? "—"}</span>
        </div>
        {order.payment_method_code === "cod" ? (
          <p className="text-xs text-muted">
            COD stays pending until a collection is recorded. Delivery does not mark this order paid.
          </p>
        ) : null}
        {order.payment_method_code === "cod" ? null : canManagePayment ? (
          <div className="space-y-2">
            <p className="text-xs text-muted">
              Online paid status comes only from verified provider confirmation (IPN / execute / reconcile).
              Manual override cannot mark this order paid. Use Finance refunds for refunds.
            </p>
            <div className="flex flex-wrap items-end gap-2">
              <Select
                label="Ops payment note status"
                value={paymentStatus === "paid" || paymentStatus === "authorized" || paymentStatus === "refunded" || paymentStatus === "partially_refunded" ? "pending" : paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
              >
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </Select>
              <Input
                label="Ops note"
                value={paymentNote}
                onChange={(e) => setPaymentNote(e.target.value)}
                placeholder="Customer reported failure / ops note"
              />
              <Button disabled={busy} onClick={() => setConfirm("payment")}>
                Update status
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-muted">
            Online payment ops require <code>finance.manage</code>. Paid capture is provider-verified only.
          </p>
        )}
        {codInfo ? (
          <div className="space-y-2 rounded border border-[var(--color-border)] p-3 text-sm">
            <p>
              Due {formatMinor(codInfo.amount_due_minor, codInfo.currency_code ?? order.currency_code ?? "BDT")} ·
              received {formatMinor(codInfo.amount_collected_minor, codInfo.currency_code ?? order.currency_code ?? "BDT")} ·{" "}
              <StatusBadge status={codInfo.collection_status} />
            </p>
            <p className="text-xs text-muted">
              Collected status means the courier or staff recorded cash. Merchant settlement stays open until a remittance is reconciled.
            </p>
            <div className="flex flex-wrap items-end gap-2">
              <Input
                label="Amount received (minor)"
                className="!w-44"
                value={codAmount}
                onChange={(e) => setCodAmount(e.target.value)}
              />
              <Input
                label="Collector reference"
                className="!w-44"
                value={courierRef}
                onChange={(e) => setCourierRef(e.target.value)}
                placeholder="Courier or staff ref"
              />
              <Button
                disabled={busy || codInfo.collection_status === "collected"}
                onClick={() => setConfirm("collect")}
              >
                Record collection
              </Button>
            </div>
            {canManagePayment ? (
              <div className="flex flex-wrap items-end gap-2">
                <Input
                  label="Reversal reason"
                  value={codReverseReason}
                  onChange={(e) => setCodReverseReason(e.target.value)}
                />
                <Button
                  variant="danger"
                  disabled={busy || codInfo.amount_collected_minor < 1}
                  onClick={() => setConfirm("reverse-cod")}
                >
                  Reverse collection
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
        <ul className="space-y-2 text-sm text-muted">
          {(order.payment_attempts ?? []).map((p, idx) => (
            <li key={idx} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--color-border)] p-2">
              <div>
                <div>
                  <span className="font-medium text-[var(--color-ink)]">{p.provider}</span>
                  {p.is_sandbox ? " · sandbox" : ""} · {p.status} ·{" "}
                  {formatMinor(p.amount_minor, p.currency_code ?? order.currency_code ?? "BDT")}
                </div>
                <div className="font-mono text-xs">
                  ref {p.attempt_ref}
                  {p.provider_txn_id ? ` · txn ${p.provider_txn_id}` : ""}
                </div>
                {p.reconciliation_error ? (
                  <div className="text-xs text-red-700">Reconciliation: {p.reconciliation_error}</div>
                ) : null}
              </div>
              {(p as { id?: number }).id ? (
                <Button
                  variant="ghost"
                  className="text-xs"
                  disabled={busy}
                  onClick={() =>
                    void reconcilePaymentAttempt(Number((p as { id?: number }).id))
                      .then(() => {
                        pushToast({ title: "Attempt reconciled", tone: "success" });
                        return load();
                      })
                      .catch((err) =>
                        pushToast({ title: "Reconcile failed", description: errorMessage(err), tone: "error" }),
                      )
                  }
                >
                  Reconcile
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="surface-panel space-y-3 p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Fulfillment · pick & pack · shipments
        </h2>
        <p className="text-xs text-muted">
          Warehouse {order.warehouse?.name ?? "—"} · {order.shipping_method_code ?? "No shipping method"} ·{" "}
          {order.confirmed_at ? `Confirmed ${new Date(order.confirmed_at).toLocaleString()}` : "Not confirmed"}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={busy || Boolean(order.confirmed_at) || order.status === "cancelled"}
            onClick={() => setConfirm("confirm-order")}
          >
            Confirm order
          </Button>
          <Button
            disabled={busy || !order.confirmed_at || order.status !== "placed" && order.status !== "paid"}
            onClick={() => setConfirm("allocate")}
          >
            Allocate reserved stock
          </Button>
          <Button disabled={busy || !order.allocations?.length || Boolean(activePick) || Boolean(completedPick)} variant="secondary" onClick={() => setConfirm("pick")}>
            Create pick task
          </Button>
        </div>
        {activePick ? (
          <div className="space-y-2 rounded border border-[var(--color-border)] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">
                Pick #{activePick.id} <StatusBadge status={activePick.status} />
              </p>
              <Button
                variant="secondary"
                disabled={busy || activePick.status !== "open"}
                onClick={() =>
                  void startPick(activePick.id)
                    .then(() => load())
                    .catch((err) =>
                      pushToast({ title: "Start pick failed", description: errorMessage(err), tone: "error" }),
                    )
                }
              >
                Start picking
              </Button>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-muted">
                <tr>
                  <th className="py-1">SKU</th>
                  <th>Product</th>
                  <th>Bin</th>
                  <th>To pick</th>
                  <th>Picked</th>
                </tr>
              </thead>
              <tbody>
                {(activePick.lines ?? []).map((line) => (
                  <tr key={line.id} className="border-t border-[var(--color-border)]">
                    <td className="py-1 font-mono text-xs">{line.sku ?? "—"}</td>
                    <td>
                      {line.name ?? "—"}
                      {line.variant_name ? <span className="text-muted"> · {line.variant_name}</span> : null}
                    </td>
                    <td>{line.bin_code ?? "Not assigned"}</td>
                    <td>{line.quantity_requested ?? 0}</td>
                    <td>
                      <Input
                        label="Picked"
                        className="!w-24"
                        value={pickQty[line.id] ?? String(line.quantity_requested ?? 0)}
                        onChange={(e) => setPickQty((current) => ({ ...current, [line.id]: e.target.value }))}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Button disabled={busy} onClick={() => void completeLatestPick()}>
              Complete picking
            </Button>
          </div>
        ) : null}
        <div className="flex flex-wrap items-end gap-2">
          <Input label="Carrier code" className="!w-36" value={carrier} onChange={(e) => setCarrier(e.target.value)} />
          <Input
            label="Package weight (g)"
            className="!w-36"
            value={packageWeight}
            onChange={(e) => setPackageWeight(e.target.value)}
          />
          <Button disabled={busy || !completedPick || Boolean(packedShipment) || Boolean(dispatchedShipment)} onClick={() => setConfirm("pack")}>
            Mark packing complete
          </Button>
          <Input
            label="Tracking number"
            className="!w-44"
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            placeholder="Only if the carrier gave one"
          />
          <Button disabled={busy || !packedShipment} onClick={() => setConfirm("dispatch")}>
            Dispatch
          </Button>
          <Button variant="secondary" disabled={busy || !dispatchedShipment || dispatchedShipment.status === "delivered"} onClick={() => setConfirm("deliver")}>
            Confirm delivery
          </Button>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <Input
            label="Exception code"
            className="!w-40"
            value={exceptionCode}
            onChange={(e) => setExceptionCode(e.target.value)}
          />
          <Button variant="danger" disabled={busy || !dispatchShipmentId} onClick={() => void recordException()}>
            Record exception
          </Button>
          <Button variant="ghost" disabled={busy || !reverseAllocationId} onClick={() => setConfirm("reverse")}>
            Reverse allocation
          </Button>
        </div>

        <div className="grid gap-3 text-sm md:grid-cols-2">
          <div>
            <p className="font-medium">Pick tasks</p>
            {pickTasks.length === 0 ? (
              <p className="text-muted">None</p>
            ) : (
              pickTasks.map((t) => (
                <div key={t.id} className="py-1">
                  <div className="flex items-center gap-2">
                    #{t.id} <StatusBadge status={t.status} />
                  </div>
                  {(t.lines ?? []).map((line) => (
                    <p key={line.id} className="text-xs text-muted">
                      {line.sku ?? "SKU"} · pick {line.quantity_picked ?? 0}/{line.quantity_requested ?? 0}
                      {line.bin_code ? ` · bin ${line.bin_code}` : " · bin not assigned"}
                    </p>
                  ))}
                </div>
              ))
            )}
          </div>
          <div>
            <p className="font-medium">Shipments & Tracking</p>
            {(order.shipments ?? []).length === 0 ? (
              <p className="text-muted">None</p>
            ) : (
              (order.shipments ?? []).map((s) => (
                <div key={s.id} className="space-y-1 rounded border border-[var(--color-border)] p-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      #{s.id} <StatusBadge status={s.status} /> {s.carrier_code} {s.tracking_number}
                    </span>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        className="!px-2 !py-0.5 text-xs"
                        onClick={() =>
                          void registerShipment(s.id)
                            .then(() => {
                              pushToast({ title: "Registered with carrier adapter", tone: "success" });
                              return load();
                            })
                            .catch((err) =>
                              pushToast({ title: "Register failed", description: errorMessage(err), tone: "error" }),
                            )
                        }
                      >
                        Register
                      </Button>
                      <Button
                        variant="ghost"
                        className="!px-2 !py-0.5 text-xs"
                        onClick={() =>
                          void syncShipmentTracking(s.id)
                            .then(() => {
                              pushToast({ title: "Tracking synced", tone: "success" });
                              return load();
                            })
                            .catch((err) =>
                              pushToast({ title: "Sync failed", description: errorMessage(err), tone: "error" }),
                            )
                        }
                      >
                        Sync
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="surface-panel space-y-3 p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Cancellation · returns · inspections · refunds
        </h2>
        <div className="flex flex-wrap items-end gap-2">
          <Input label="Cancel reason" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
          <Button variant="danger" disabled={busy || order.cancellable === false} onClick={() => setConfirm("cancel")}>
            Cancel order
          </Button>
        </div>
        {(order.returns ?? []).length > 0 ? (
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="font-semibold text-muted">Order returns:</span>
            {(order.returns ?? []).map((r) => (
              <Button
                key={r.id}
                variant={String(r.id) === returnId ? "secondary" : "ghost"}
                className="!px-2 !py-0.5 text-xs"
                onClick={() => {
                  setReturnId(String(r.id));
                  setActiveReturn(r);
                }}
              >
                #{r.id} ({r.status})
              </Button>
            ))}
          </div>
        ) : null}
        <div className="flex flex-wrap items-end gap-2">
          <Button disabled={busy} onClick={() => setConfirm("return")}>
            Request return (first line)
          </Button>
          <Input label="Return ID" value={returnId} onChange={(e) => setReturnId(e.target.value)} />
          <Button
            variant="secondary"
            disabled={busy || !returnId}
            onClick={() =>
              void getReturn(returnId)
                .then((res) => setActiveReturn(res.data))
                .catch((err) =>
                  pushToast({ title: "Return load failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Load return
          </Button>
          <Button disabled={busy || !returnId} onClick={() => setConfirm("authorize")}>
            Authorize
          </Button>
          <Button disabled={busy || !returnId} onClick={() => setConfirm("receive")}>
            Receive
          </Button>
          <Button disabled={busy || !returnId} onClick={() => setConfirm("inspect")}>
            Inspect
          </Button>
          <Button disabled={busy || !returnId} onClick={() => setConfirm("restock")}>
            Restock
          </Button>
          <Button variant="ghost" disabled={busy || !returnId} onClick={() => setConfirm("dispose")}>
            Dispose
          </Button>
          <Button disabled={busy || !returnId} onClick={() => setConfirm("approve-refund")}>
            Approve refund
          </Button>
          <Button disabled={busy || !returnId} onClick={() => setConfirm("execute-refund")}>
            Execute refund
          </Button>
        </div>
        {activeReturn ? (
          <div className="rounded border border-[var(--color-border)] p-3 text-sm">
            Return #{activeReturn.id} <StatusBadge status={activeReturn.status} />
            <ul className="mt-2 list-disc pl-5">
              {(activeReturn.items ?? []).map((i) => (
                <li key={i.id}>
                  Item {i.order_item_id} × {i.quantity}
                </li>
              ))}
            </ul>
            {(activeReturn.refunds ?? []).length ? (
              <p className="mt-2">
                Refunds:{" "}
                {(activeReturn.refunds ?? []).map((r) => `${r.status} ${formatMinor(r.amount_minor)}`).join(", ")}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="surface-panel space-y-3 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Internal notes</h2>
          <div className="flex gap-2">
            <Input
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Add internal staff note..."
            />
            <Button
              disabled={busy || !noteInput.trim()}
              onClick={() =>
                void addOrderNote(order.order_number, noteInput.trim())
                  .then(() => {
                    setNoteInput("");
                    pushToast({ title: "Note added", tone: "success" });
                    return load();
                  })
                  .catch((err) =>
                    pushToast({ title: "Note failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Add note
            </Button>
          </div>
          {(order.notes ?? []).length === 0 ? (
            <p className="text-sm text-muted">No internal notes yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {(order.notes ?? []).map((n) => (
                <li key={n.id} className="rounded border border-[var(--color-border)] p-2">
                  <p>{n.note}</p>
                  <p className="text-xs text-muted">
                    {n.author?.name ?? "Staff"} · {n.created_at ? new Date(n.created_at).toLocaleString() : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="surface-panel space-y-2 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Audit history</h2>
          {(order.timeline ?? []).length === 0 ? (
            <p className="text-sm text-muted">No status history loaded.</p>
          ) : (
            <ol className="space-y-2 text-sm">
              {(order.timeline ?? []).map((h, idx) => (
                <li key={idx} className="border-l-2 border-[var(--color-soft-violet)] pl-3">
                  <span className="font-medium">{h.field}</span>: {h.from ?? "—"} → {h.to ?? "—"}
                  {h.note ? <span className="text-muted"> — {h.note}</span> : null}
                  <div className="text-xs text-muted">
                    {h.actor?.name ? `${h.actor.name} · ` : ""}
                    {h.changed_at ? new Date(h.changed_at).toLocaleString() : ""}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      <Drawer open={packingSlip != null} onClose={() => setPackingSlip(null)} title="Packing slip & order invoice summary">
        {packingSlip ? (
          <div className="space-y-3 p-4 text-sm">
            <pre className="whitespace-pre-wrap rounded bg-[var(--color-canvas)] p-3 text-xs">
              {JSON.stringify(packingSlip, null, 2)}
            </pre>
            <Button variant="secondary" onClick={() => window.print()}>
              Print
            </Button>
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={confirm != null}
        title="Confirm operational action"
        message={`Confirm “${confirm}” for order ${order.order_number}. Concurrent conflicts return 409 — reload and retry.`}
        confirmLabel="Confirm"
        danger={confirm === "cancel" || confirm === "dispose"}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void runConfirmed()}
      />
    </div>
  );
}
