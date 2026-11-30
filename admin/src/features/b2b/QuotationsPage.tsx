import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { toMinor, unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { formatMinor } from "@/lib/money";
import {
  acceptQuotation,
  approveQuotation,
  buildQuotation,
  convertQuotation,
  getQuotation,
  listQuotations,
  sendQuotation,
  submitQuotation,
  type Quotation,
} from "@/services/b2b";

type QuoteAction =
  | "submit"
  | "approve"
  | "send"
  | "accept"
  | "convert"
  | null;

export function QuotationsPage() {
  const [params] = useSearchParams();
  const rfqPrefill = params.get("rfq") ?? "";
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("b2b.manage");
  const canApprove = hasPermission("b2b.quote_approve");
  const [rows, setRows] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Quotation | null>(null);
  const [rfqId, setRfqId] = useState(rfqPrefill);
  const [variantId, setVariantId] = useState("");
  const [qty, setQty] = useState("1");
  const [unitMajor, setUnitMajor] = useState("");
  const [confirm, setConfirm] = useState<QuoteAction>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await listQuotations();
      setRows(unwrapList<Quotation>(res.data));
    } catch (err) {
      pushToast({ title: "Quotations load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const columns: Column<Quotation>[] = [
    {
      id: "id",
      header: "Quote",
      cell: (r) => (
        <button
          type="button"
          className="font-medium text-[var(--color-ai-violet)]"
          onClick={() =>
            void getQuotation(r.id)
              .then((res) => setSelected(res.data))
              .catch((err) =>
                pushToast({ title: "Quote load failed", description: errorMessage(err), tone: "error" }),
              )
          }
        >
          #{r.id}
        </button>
      ),
    },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { id: "rfq", header: "RFQ", cell: (r) => r.rfq_id ?? "—" },
    {
      id: "total",
      header: "Total",
      cell: (r) => formatMinor(r.total_amount_minor),
    },
  ];

  async function runAction(action: Exclude<QuoteAction, null>) {
    if (!selected) return;
    setConfirm(null);
    try {
      const res =
        action === "submit"
          ? await submitQuotation(selected.id)
          : action === "approve"
            ? await approveQuotation(selected.id)
            : action === "send"
              ? await sendQuotation(selected.id)
              : action === "accept"
                ? await acceptQuotation(selected.id)
                : await convertQuotation(selected.id, {
                    idempotency_key: `convert-${selected.id}-${Date.now()}`,
                  });
      if (action === "convert") {
        pushToast({
          title: "Converted to order",
          description: JSON.stringify(res.data).slice(0, 140),
          tone: "success",
        });
      } else {
        setSelected(res.data as Quotation);
        pushToast({ title: `Quotation ${action}`, tone: "success" });
      }
      await load();
    } catch (err) {
      pushToast({ title: `${action} failed`, description: errorMessage(err), tone: "error" });
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "B2B", to: "/customers/b2b" }, { label: "Quotations" }]}
        title="Quotation builder & approvals"
        description="Build → submit → approve (b2b.quote_approve) → send → accept → convert to order."
      />
      {canManage ? (
        <div className="surface-panel grid gap-3 p-4 md:grid-cols-4">
          <Input label="RFQ ID" value={rfqId} onChange={(e) => setRfqId(e.target.value)} />
          <Input
            label="Variant ID"
            value={variantId}
            onChange={(e) => setVariantId(e.target.value)}
          />
          <Input label="Qty" value={qty} onChange={(e) => setQty(e.target.value)} />
          <Input
            label="Unit price (BDT)"
            value={unitMajor}
            onChange={(e) => setUnitMajor(e.target.value)}
          />
          <div className="md:col-span-4">
            <Button
              onClick={() =>
                void buildQuotation(rfqId, {
                  lines: [
                    {
                      product_variant_id: Number(variantId),
                      quantity: Number(qty),
                      unit_price_amount_minor: toMinor(unitMajor),
                    },
                  ],
                })
                  .then((res) => {
                    setSelected(res.data);
                    pushToast({ title: "Quotation built", tone: "success" });
                    return load();
                  })
                  .catch((err) =>
                    pushToast({ title: "Build failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Build quotation
            </Button>
          </div>
        </div>
      ) : null}
      <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} loading={loading} />
      {selected ? (
        <div className="surface-panel space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">Quotation #{selected.id}</h2>
            <StatusBadge status={selected.status} />
          </div>
          <ul className="list-disc pl-5 text-sm">
            {(selected.lines ?? []).map((l) => (
              <li key={l.id}>
                Variant {l.product_variant_id} × {l.quantity} @ {formatMinor(l.unit_price_amount_minor)}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            {canManage ? (
              <>
                <Button onClick={() => setConfirm("submit")}>Submit</Button>
                <Button variant="secondary" onClick={() => setConfirm("send")}>
                  Send
                </Button>
                <Button variant="secondary" onClick={() => setConfirm("accept")}>
                  Accept
                </Button>
                <Button onClick={() => setConfirm("convert")}>Convert to order</Button>
              </>
            ) : null}
            {canApprove ? (
              <Button variant="secondary" onClick={() => setConfirm("approve")}>
                Approve
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
      <ConfirmDialog
        open={confirm != null}
        title={`Confirm ${confirm}?`}
        message="Quotation transitions are explicit. Convert creates a commerce order."
        confirmLabel="Confirm"
        onCancel={() => setConfirm(null)}
        onConfirm={() => void runAction(confirm!)}
      />
    </div>
  );
}
