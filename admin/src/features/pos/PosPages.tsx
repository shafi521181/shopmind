import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { formatCount, formatMinor } from "@/lib/money";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import { reconcilePosShift } from "@/services/finance";
import { listWarehouses, type Warehouse } from "@/services/inventory";
import {
  closeShift,
  createRegister,
  getReceipt,
  getReturnEligibility,
  listRegisters,
  listSales,
  listShifts,
  openShift,
  processReturn,
  type PosReceipt,
  type PosRegister,
  type PosReturnEligibility,
  type PosSale,
  type PosShift,
} from "@/services/pos";
import { apiErrorText, parseBdtToMinor } from "./terminal/posUtils";
import { printReceipt } from "./terminal/printReceipt";
import { ReceiptView } from "./terminal/ReceiptView";

export { PosTerminalPage as PosCheckoutPage } from "./terminal/PosTerminalPage";

export function PosRegistersPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission("pos.manage");
  const { pushToast } = useUi();
  const [rows, setRows] = useState<PosRegister[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [shiftFor, setShiftFor] = useState<PosRegister | null>(null);
  const [float, setFloat] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, wRes] = await Promise.all([listRegisters(), listWarehouses()]);
      setRows(unwrapList<PosRegister>(res.data));
      setWarehouses(unwrapList<Warehouse>(wRes.data));
    } catch (err) {
      pushToast({ title: "Registers failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const floatMinor = float.trim() === "" ? 0 : parseBdtToMinor(float);

  const columns: Column<PosRegister>[] = [
    { id: "code", header: "Code", cell: (r) => r.code },
    { id: "name", header: "Name", cell: (r) => r.name },
    {
      id: "warehouse",
      header: "Stock location",
      cell: (r) => warehouses.find((w) => w.id === r.warehouse_id)?.name ?? "Default warehouse",
    },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status ?? "active"} /> },
    {
      id: "actions",
      header: "",
      cell: (r) => (
        <Button
          variant="ghost"
          className="!px-2 !py-1 text-xs"
          onClick={() => {
            setFloat("");
            setShiftFor(r);
          }}
        >
          Open shift
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader crumbs={[{ label: "POS" }]} title="Register dashboard" description="POS registers from staff POS APIs." />
      {canManage ? (
        <form
          className="surface-panel flex flex-wrap items-end gap-2 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void createRegister({
              code,
              name,
              ...(warehouseId ? { warehouse_id: Number(warehouseId) } : {}),
            })
              .then(async () => {
                pushToast({ title: "Register created", tone: "success" });
                setCode("");
                setName("");
                setWarehouseId("");
                await load();
              })
              .catch((err) =>
                pushToast({ title: "Create failed", description: errorMessage(err), tone: "error" }),
              );
          }}
        >
          <Input label="Code" value={code} onChange={(e) => setCode(e.target.value)} required />
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Select label="Warehouse" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
            <option value="">Default / Any</option>
            {warehouses.map((w) => (
              <option key={w.id} value={String(w.id)}>
                {w.name}
              </option>
            ))}
          </Select>
          <Button type="submit">Add register</Button>
        </form>
      ) : null}
      <DataTable columns={columns} rows={rows} rowKey={(r) => String(r.id)} loading={loading} />

      <Modal
        open={shiftFor != null}
        onClose={() => setShiftFor(null)}
        title={shiftFor ? `Open shift · ${shiftFor.name}` : "Open shift"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShiftFor(null)}>
              Cancel
            </Button>
            <Button
              disabled={floatMinor == null}
              onClick={() => {
                if (!shiftFor || floatMinor == null) return;
                const target = shiftFor;
                void openShift(target.id, floatMinor)
                  .then(() => {
                    setShiftFor(null);
                    pushToast({ title: "Shift opened", description: "Go to Cashier to start selling.", tone: "success" });
                  })
                  .catch((err) =>
                    pushToast({ title: "Open shift failed", description: apiErrorText(err), tone: "error" }),
                  );
              }}
            >
              Open shift
            </Button>
          </>
        }
      >
        <Input
          label="Opening cash float (৳)"
          inputMode="decimal"
          value={float}
          placeholder="0"
          onChange={(e) => setFloat(e.target.value)}
          error={floatMinor == null ? "Enter a valid BDT amount." : undefined}
        />
      </Modal>
    </div>
  );
}

export function PosShiftsPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<PosShift[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(async () => {
        if (!active) return;
        setLoading(true);
        const r = await listShifts({ page: String(page) });
        if (!active) return;
        const p = unwrapPaginator<PosShift>(r);
        setRows(p.rows);
        setMeta(p.meta);
      })
      .catch((err) => {
        if (active) pushToast({ title: "Shifts failed", description: errorMessage(err), tone: "error" });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, pushToast]);

  const columns: Column<PosShift>[] = [
    { id: "id", header: "ID", cell: (r) => `#${r.id}` },
    { id: "register", header: "Register", cell: (r) => r.register?.name ?? `#${r.pos_register_id}` },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    {
      id: "float",
      header: "Opening float",
      cell: (r) => formatMinor(r.opening_float_amount_minor ?? 0),
    },
    {
      id: "expected",
      header: "Expected cash",
      cell: (r) => (r.expected_cash_amount_minor != null ? formatMinor(r.expected_cash_amount_minor) : "—"),
    },
    {
      id: "counted",
      header: "Counted cash",
      cell: (r) => (r.counted_cash_amount_minor != null ? formatMinor(r.counted_cash_amount_minor) : "—"),
    },
    {
      id: "variance",
      header: "Variance",
      cell: (r) => (r.cash_variance_amount_minor != null ? formatMinor(r.cash_variance_amount_minor) : "—"),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "POS", to: "/commerce/pos" }, { label: "Shifts" }]}
        title="Register shifts"
        description="Shift history for POS registers."
      />
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => String(r.id)}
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
      />
    </div>
  );
}

const PAYMENT_LABEL: Record<string, string> = { cash: "Cash", card: "Card", mobile_wallet: "Mobile wallet" };

export function PosSalesPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<PosSale[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [receipt, setReceipt] = useState<PosReceipt | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(async () => {
        if (!active) return;
        setLoading(true);
        const r = await listSales({ page: String(page) });
        if (!active) return;
        const p = unwrapPaginator<PosSale>(r);
        setRows(p.rows);
        setMeta(p.meta);
      })
      .catch((err) => {
        if (active) pushToast({ title: "Sales failed", description: errorMessage(err), tone: "error" });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, pushToast]);

  const columns: Column<PosSale>[] = [
    { id: "ref", header: "Receipt", cell: (r) => r.receipt_number ?? r.pos_sale_ref ?? `#${r.id}` },
    { id: "order", header: "Order", cell: (r) => r.order?.order_number ?? "—" },
    { id: "total", header: "Total", cell: (r) => formatMinor(r.total_amount_minor ?? 0) },
    { id: "method", header: "Payment", cell: (r) => PAYMENT_LABEL[r.payment_method ?? ""] ?? r.payment_method ?? "—" },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status ?? "completed"} /> },
    {
      id: "refunded",
      header: "Refunded",
      cell: (r) => (r.refunded_amount_minor ? formatMinor(r.refunded_amount_minor) : "—"),
    },
    { id: "sold", header: "Sold at", cell: (r) => (r.sold_at ? new Date(r.sold_at).toLocaleString() : "—") },
    {
      id: "receipt",
      header: "",
      cell: (r) => (
        <Button
          variant="secondary"
          className="!px-2 !py-1 text-xs"
          onClick={() => {
            void getReceipt(r.id)
              .then((res) => setReceipt(res.data.payload))
              .catch((err) =>
                pushToast({ title: "Receipt failed", description: errorMessage(err), tone: "error" }),
              );
          }}
        >
          View receipt
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "POS", to: "/commerce/pos" }, { label: "Sales" }]}
        title="POS payments & sales"
        description="Completed POS sales, refunds and printable receipts."
      />
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => String(r.id)}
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
      />

      <Modal
        open={receipt != null}
        onClose={() => setReceipt(null)}
        title={receipt ? `Receipt ${receipt.receipt_number}` : "POS Receipt"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReceipt(null)}>
              Close
            </Button>
            <Button onClick={() => printReceipt(receipt?.paper_width_mm === 58 ? 58 : 80)}>
              Print receipt
            </Button>
          </>
        }
      >
        {receipt ? <ReceiptView receipt={receipt} /> : null}
      </Modal>
    </div>
  );
}

const RETURN_REASONS = ["Defective / damaged", "Wrong size or variant", "Customer changed mind", "Not as described", "Other"];

export function PosReturnsPage() {
  const { hasPermission } = useAuth();
  const canRefund = hasPermission("pos.manage");
  const { pushToast } = useUi();
  const [shifts, setShifts] = useState<PosShift[]>([]);
  const [shiftId, setShiftId] = useState<number | null>(null);
  const [lookup, setLookup] = useState("");
  const [sale, setSale] = useState<PosSale | null>(null);
  const [eligibility, setEligibility] = useState<PosReturnEligibility | null>(null);
  const [finding, setFinding] = useState(false);
  const [reason, setReason] = useState(RETURN_REASONS[0]);
  const [note, setNote] = useState("");
  const [selectedQty, setSelectedQty] = useState<Record<number, number>>({});
  const [confirm, setConfirm] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [recent, setRecent] = useState<PosSale[]>([]);

  useEffect(() => {
    void Promise.all([listShifts({ status: "open" }), listSales()])
      .then(([shRes, sRes]) => {
        const openShifts = unwrapList<PosShift>(shRes.data).filter((s) => s.status === "open");
        setShifts(openShifts);
        if (openShifts[0]) setShiftId(openShifts[0].id);
        setRecent(unwrapPaginator<PosSale>(sRes).rows.slice(0, 8));
      })
      .catch((err) => pushToast({ title: "POS data failed", description: errorMessage(err), tone: "error" }));
  }, [pushToast]);

  const loadSale = async (target: PosSale) => {
    setSale(target);
    setSelectedQty({});
    const res = await getReturnEligibility(target.id);
    setEligibility(res.data);
  };

  const find = async () => {
    const q = lookup.trim();
    if (!q) return;
    setFinding(true);
    try {
      const rows = unwrapPaginator<PosSale>(await listSales({ q })).rows;
      if (rows.length === 0) {
        pushToast({ title: "Sale not found", description: "Check the receipt or order number.", tone: "error" });
        setSale(null);
        setEligibility(null);
        return;
      }
      const first = rows[0];
      if (first) await loadSale(first);
    } catch (err) {
      pushToast({ title: "Lookup failed", description: apiErrorText(err), tone: "error" });
    } finally {
      setFinding(false);
    }
  };

  const lines = eligibility?.lines ?? [];
  const payloadLines = lines
    .filter((l) => (selectedQty[l.product_variant_id] ?? 0) > 0)
    .map((l) => ({ product_variant_id: l.product_variant_id, quantity: selectedQty[l.product_variant_id] }));
  const estimate = Math.min(
    lines.reduce((sum, l) => sum + (selectedQty[l.product_variant_id] ?? 0) * l.unit_refund_amount_minor, 0),
    eligibility?.refundable_remaining_minor ?? 0,
  );
  const fullReason = note.trim() ? `${reason}: ${note.trim()}` : reason;
  const refundBlocked = eligibility != null && eligibility.refund_method == null;

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "POS", to: "/commerce/pos" }, { label: "Returns" }]}
        title="POS returns"
        description="Find the original sale, choose returned quantities and refund cash against an open shift."
      />
      {!canRefund ? (
        <p className="rounded-[var(--radius-md)] bg-[var(--color-warning-soft)] p-3 text-sm text-[var(--color-warning)]">
          Refunds require POS manager permission. You can look up sales, but a manager must process the return.
        </p>
      ) : null}
      <div className="surface-panel space-y-4 p-4">
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void find();
          }}
        >
          <Input
            label="Receipt or order number"
            value={lookup}
            onChange={(e) => setLookup(e.target.value)}
            placeholder="RCPT-… or ORD-POS-…"
            className="min-w-[260px] flex-1"
          />
          <Button type="submit" variant="secondary" disabled={finding || !lookup.trim()}>
            {finding ? "Searching…" : "Find sale"}
          </Button>
          <Select label="Refund from shift" value={shiftId ?? ""} onChange={(e) => setShiftId(Number(e.target.value) || null)}>
            <option value="">Select open shift…</option>
            {shifts.map((sh) => (
              <option key={sh.id} value={sh.id}>
                Shift #{sh.id} (register {sh.pos_register_id})
              </option>
            ))}
          </Select>
        </form>

        {!sale && recent.length > 0 ? (
          <div className="text-sm">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Recent sales</p>
            <div className="flex flex-wrap gap-1.5">
              {recent.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => void loadSale(s).catch((err) => pushToast({ title: "Load failed", description: apiErrorText(err), tone: "error" }))}
                  className="rounded-[var(--radius-pill)] border border-[var(--color-border)] px-2.5 py-1 text-xs hover:border-[var(--color-primary)]/40"
                >
                  {s.receipt_number} · {formatMinor(s.total_amount_minor ?? 0)}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {sale && eligibility ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <p>
                <strong>{sale.receipt_number}</strong> · {sale.order?.order_number ?? ""} · paid{" "}
                {formatMinor(eligibility.total_amount_minor)} · refunded {formatMinor(eligibility.refunded_amount_minor)}
              </p>
              <StatusBadge status={sale.status ?? "completed"} />
            </div>
            {refundBlocked ? (
              <p className="text-sm text-[var(--color-danger)]">
                This sale was not paid in cash. Refunds must go through a verified payment-provider refund.
              </p>
            ) : null}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="py-1.5">Item</th>
                    <th>Sold</th>
                    <th>Returned</th>
                    <th>Refund / unit</th>
                    <th className="w-28">Return qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {lines.map((l) => (
                    <tr key={l.product_variant_id}>
                      <td className="py-2">
                        <p className="font-medium">{l.name}</p>
                        <p className="text-xs text-muted">{l.sku}</p>
                      </td>
                      <td>{formatCount(l.sold_quantity)}</td>
                      <td>{formatCount(l.returned_quantity)}</td>
                      <td className="tabular-nums">{formatMinor(l.unit_refund_amount_minor)}</td>
                      <td>
                        <input
                          aria-label={`Return quantity for ${l.sku}`}
                          type="number"
                          min={0}
                          max={l.returnable_quantity}
                          disabled={l.returnable_quantity === 0}
                          value={selectedQty[l.product_variant_id] ?? 0}
                          onChange={(e) =>
                            setSelectedQty({
                              ...selectedQty,
                              [l.product_variant_id]: Math.min(
                                l.returnable_quantity,
                                Math.max(0, Math.floor(Number(e.target.value) || 0)),
                              ),
                            })
                          }
                          className="w-20 rounded-[var(--radius-md)] border border-[var(--color-border)] px-2 py-1 disabled:opacity-40"
                        />
                        <span className="ml-1 text-xs text-muted">/ {l.returnable_quantity}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Select label="Return reason" value={reason} onChange={(e) => setReason(e.target.value)}>
                {RETURN_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </Select>
              <Input label="Note (optional)" value={note} maxLength={150} onChange={(e) => setNote(e.target.value)} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm">
                Estimated cash refund: <strong>{formatMinor(estimate)}</strong>
                <span className="ml-1 text-xs text-muted">(includes discount share; final amount set by server)</span>
              </p>
              <Button
                variant="danger"
                disabled={!canRefund || !shiftId || payloadLines.length === 0 || refundBlocked || processing}
                onClick={() => setConfirm(true)}
              >
                Process return
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirm}
        title={`Refund ${formatMinor(estimate)} in cash?`}
        message="Returned items are restocked at the register warehouse and the refund is deducted from the open shift's expected cash."
        confirmLabel="Process return"
        danger
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          if (!sale || !shiftId) return;
          setConfirm(false);
          setProcessing(true);
          void processReturn(sale.id, {
            pos_shift_id: shiftId,
            type: "return",
            reason: fullReason,
            lines: payloadLines,
          })
            .then(async (res) => {
              pushToast({
                title: "Return processed",
                description: `${res.data.return_ref} · refund ${formatMinor(res.data.refund_amount_minor)}`,
                tone: "success",
              });
              const refreshed = unwrapPaginator<PosSale>(await listSales({ q: sale.receipt_number ?? "" })).rows[0];
              await loadSale(refreshed ?? sale);
            })
            .catch((err) => pushToast({ title: "Return failed", description: apiErrorText(err), tone: "error" }))
            .finally(() => setProcessing(false));
        }}
      />
    </div>
  );
}

export function PosClosingPage() {
  const { hasPermission } = useAuth();
  const canReconcile = hasPermission("finance.reconcile");
  const { pushToast } = useUi();
  const [shifts, setShifts] = useState<PosShift[]>([]);
  const [shiftId, setShiftId] = useState<number | null>(null);
  const [counted, setCounted] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const countedMinor = parseBdtToMinor(counted);

  useEffect(() => {
    void listShifts({ status: "open" })
      .then((r) => setShifts(unwrapList(r.data)))
      .catch((err) => pushToast({ title: "Shifts failed", description: errorMessage(err), tone: "error" }))
      .finally(() => setLoading(false));
  }, [pushToast]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "POS", to: "/commerce/pos" }, { label: "Closing" }]}
        title="Closing & reconciliation"
        description="Close an open shift with counted cash, then optionally reconcile via finance."
      />
      {loading ? (
        <Spinner label="Loading…" />
      ) : (
        <div className="surface-panel space-y-3 p-4">
          <Select
            label="Open shift"
            value={shiftId ?? ""}
            onChange={(e) => setShiftId(Number(e.target.value) || null)}
          >
            <option value="">Select open shift…</option>
            {shifts.map((s) => (
              <option key={s.id} value={s.id}>
                #{s.id} · register {s.pos_register_id}
              </option>
            ))}
          </Select>
          <Input
            label="Counted cash (৳)"
            inputMode="decimal"
            value={counted}
            placeholder="0"
            onChange={(e) => setCounted(e.target.value)}
            error={counted.trim() !== "" && countedMinor == null ? "Enter a valid BDT amount." : undefined}
          />
          <Input label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={!shiftId || countedMinor == null}
              onClick={() => {
                if (!shiftId || countedMinor == null) return;
                void closeShift(shiftId, countedMinor, notes || undefined)
                  .then(async (res) => {
                    pushToast({
                      title: "Shift closed",
                      description: `Expected ${formatMinor(res.data.expected_cash_amount_minor ?? 0)} · variance ${formatMinor(res.data.cash_variance_amount_minor ?? 0)}`,
                      tone: "success",
                    });
                    const r = await listShifts({ status: "open" });
                    setShifts(unwrapList(r.data));
                    setShiftId(null);
                    setCounted("");
                  })
                  .catch((err) =>
                    pushToast({ title: "Close failed", description: errorMessage(err), tone: "error" }),
                  );
              }}
            >
              Close shift
            </Button>
            {canReconcile ? (
              <Button
                variant="secondary"
                disabled={!shiftId}
                onClick={() => {
                  if (!shiftId) return;
                  void reconcilePosShift(shiftId)
                    .then(() => pushToast({ title: "POS shift reconciled", tone: "success" }))
                    .catch((err) =>
                      pushToast({
                        title: "Reconcile failed",
                        description: errorMessage(err),
                        tone: "error",
                      }),
                    );
                }}
              >
                Finance reconcile
              </Button>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
