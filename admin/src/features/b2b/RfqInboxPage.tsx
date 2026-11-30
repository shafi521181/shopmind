import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import {
  assignRfq,
  createRfq,
  getRfq,
  listRfqs,
  type Rfq,
} from "@/services/b2b";

export function RfqInboxPage() {
  const [params] = useSearchParams();
  const companyPrefill = params.get("company") ?? "";
  const { pushToast } = useUi();
  const { user, hasPermission } = useAuth();
  const canManage = hasPermission("b2b.manage");
  const [rows, setRows] = useState<Rfq[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Rfq | null>(null);
  const [form, setForm] = useState({
    company_id: companyPrefill,
    product_variant_id: "",
    quantity: "1",
    description: "",
  });

  async function load() {
    setLoading(true);
    try {
      const res = await listRfqs();
      setRows(unwrapList<Rfq>(res.data));
    } catch (err) {
      pushToast({ title: "RFQs load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const columns: Column<Rfq>[] = [
    {
      id: "id",
      header: "RFQ",
      cell: (r) => (
        <button
          type="button"
          className="font-medium text-[var(--color-ai-violet)]"
          onClick={() =>
            void getRfq(r.id)
              .then((res) => setSelected(res.data))
              .catch((err) =>
                pushToast({ title: "RFQ load failed", description: errorMessage(err), tone: "error" }),
              )
          }
        >
          #{r.id}
        </button>
      ),
    },
    { id: "company", header: "Company", cell: (r) => r.company_id },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { id: "priority", header: "Priority", cell: (r) => r.priority ?? "normal" },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "B2B", to: "/customers/b2b" }, { label: "RFQs" }]}
        title="RFQ inbox"
        description="Inbound corporate requests for quotation."
      />
      {canManage ? (
        <div className="surface-panel grid gap-3 p-4 md:grid-cols-4">
          <Input
            label="Company ID"
            value={form.company_id}
            onChange={(e) => setForm({ ...form, company_id: e.target.value })}
          />
          <Input
            label="Variant ID"
            value={form.product_variant_id}
            onChange={(e) => setForm({ ...form, product_variant_id: e.target.value })}
          />
          <Input
            label="Qty"
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: e.target.value })}
          />
          <Input
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="md:col-span-4">
            <Button
              onClick={() =>
                void createRfq({
                  company_id: Number(form.company_id),
                  lines: [
                    {
                      product_variant_id: form.product_variant_id
                        ? Number(form.product_variant_id)
                        : undefined,
                      quantity: Number(form.quantity),
                      description: form.description || undefined,
                    },
                  ],
                })
                  .then(() => {
                    pushToast({ title: "RFQ created", tone: "success" });
                    return load();
                  })
                  .catch((err) =>
                    pushToast({ title: "RFQ create failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Create RFQ
            </Button>
          </div>
        </div>
      ) : null}
      <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} loading={loading} />
      {selected ? (
        <div className="surface-panel space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">RFQ #{selected.id}</h2>
            <StatusBadge status={selected.status} />
            {canManage ? (
              <Button
                variant="secondary"
                onClick={() =>
                  void assignRfq(selected.id, Number(user?.id))
                    .then(() => {
                      pushToast({ title: "RFQ assigned", tone: "success" });
                      return getRfq(selected.id);
                    })
                    .then((res) => setSelected(res.data))
                    .catch((err) =>
                      pushToast({ title: "Assign failed", description: errorMessage(err), tone: "error" }),
                    )
                }
              >
                Assign to me
              </Button>
            ) : null}
            <Link
              className="text-sm text-[var(--color-ai-violet)]"
              to={`/customers/b2b/quotations?rfq=${selected.id}`}
            >
              Build quotation →
            </Link>
          </div>
          <ul className="list-disc pl-5 text-sm">
            {(selected.lines ?? []).map((l) => (
              <li key={l.id}>
                Line {l.id}: variant {l.product_variant_id ?? "—"} × {l.quantity} {l.description}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
