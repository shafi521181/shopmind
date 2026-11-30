import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Drawer } from "@/components/ui/Drawer";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import {
  CompanyForm,
  type CompanyFormPayload,
} from "@/features/b2b/components/CompanyForm";
import { toMinor, unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { formatMinor } from "@/lib/money";
import {
  addCompanyContact,
  createCompany,
  getCompany,
  listCompanies,
  setCompanyCreditLimit,
  updateCompany,
  type Company,
} from "@/services/b2b";

export function CompaniesPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("b2b.manage");
  const canCredit = hasPermission("finance.credit");

  const [rows, setRows] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<Company | null>(null);
  const [busy, setBusy] = useState(false);
  const [contact, setContact] = useState({ name: "", email: "", user_id: "" });
  const [creditMajor, setCreditMajor] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listCompanies();
      setRows(unwrapList<Company>(res.data));
    } catch (err) {
      pushToast({ title: "Companies load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  function selectCompany(c: Company) {
    setSelected(c);
    setCreditMajor(String(((c.credit_limit_amount_minor ?? 0) / 100).toFixed(0)));
  }

  async function handleCreate(payload: CompanyFormPayload) {
    setBusy(true);
    try {
      await createCompany(payload);
      pushToast({ title: "Company created", tone: "success" });
      setCreateOpen(false);
      await load();
    } catch (err) {
      pushToast({ title: "Create failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdate(payload: CompanyFormPayload) {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await updateCompany(selected.id, payload);
      selectCompany(res.data);
      pushToast({ title: "Company updated", tone: "success" });
      await load();
    } catch (err) {
      pushToast({ title: "Update failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<Company>[] = [
    {
      id: "name",
      header: "Company",
      sortable: true,
      filterable: true,
      sortValue: (r) => r.name,
      filterValue: (r) => r.name,
      cell: (r) => (
        <button
          type="button"
          className="font-medium text-[var(--color-ai-violet)] hover:underline"
          onClick={() =>
            void getCompany(r.id)
              .then((res) => selectCompany(res.data))
              .catch((err) =>
                pushToast({ title: "Company load failed", description: errorMessage(err), tone: "error" }),
              )
          }
        >
          {r.name}
        </button>
      ),
    },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status ?? "active"} /> },
    { id: "email", header: "Billing", cell: (r) => r.billing_email ?? "—" },
    {
      id: "terms",
      header: "Terms",
      cell: (r) => `${r.payment_terms_days ?? 0}d`,
    },
    {
      id: "credit",
      header: "Credit limit",
      cell: (r) => formatMinor(r.credit_limit_amount_minor),
    },
    {
      id: "actions",
      header: "Actions",
      cell: (r) => (
        <Button
          variant="secondary"
          className="!px-2 !py-1 text-xs"
          onClick={() =>
            void getCompany(r.id)
              .then((res) => selectCompany(res.data))
              .catch((err) =>
                pushToast({ title: "Company load failed", description: errorMessage(err), tone: "error" }),
              )
          }
        >
          View / Edit
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Customers", to: "/customers" }, { label: "B2B" }]}
        title="Corporate accounts"
        description="Single-vendor corporate accounts, contacts, credit limits, and payment terms."
        actions={
          canManage ? <Button onClick={() => setCreateOpen(true)}>+ Create account</Button> : undefined
        }
      />

      <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} loading={loading} />

      <Drawer open={createOpen} onClose={() => setCreateOpen(false)} title="Create corporate account">
        <div className="p-4">
          <CompanyForm
            mode="create"
            busy={busy}
            onSubmit={handleCreate}
            onCancel={() => setCreateOpen(false)}
          />
        </div>
      </Drawer>

      {selected ? (
        <div className="surface-panel space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold">{selected.name}</h2>
              <StatusBadge status={selected.status ?? "active"} />
              <Link className="text-sm text-[var(--color-ai-violet)]" to={`/customers/b2b/rfqs?company=${selected.id}`}>
                RFQs →
              </Link>
            </div>
            <Button variant="ghost" className="text-xs" onClick={() => setSelected(null)}>
              Close
            </Button>
          </div>

          {canManage ? (
            <CompanyForm
              key={`edit-${selected.id}`}
              mode="edit"
              initial={selected}
              busy={busy}
              onSubmit={handleUpdate}
            />
          ) : null}

          {canCredit ? (
            <div className="flex max-w-sm items-end gap-2 border-t border-[var(--color-border)] pt-3">
              <Input
                label="Credit limit (BDT)"
                value={creditMajor}
                onChange={(e) => setCreditMajor(e.target.value)}
              />
              <Button
                onClick={() =>
                  void setCompanyCreditLimit(selected.id, toMinor(creditMajor))
                    .then((res) => {
                      selectCompany(res.data);
                      pushToast({ title: "Credit limit saved", tone: "success" });
                      return load();
                    })
                    .catch((err) =>
                      pushToast({ title: "Credit limit failed", description: errorMessage(err), tone: "error" }),
                    )
                }
              >
                Set limit
              </Button>
            </div>
          ) : null}

          <ul className="space-y-1 text-sm">
            {(selected.contacts ?? []).map((c) => (
              <li key={c.id}>
                {c.name} · {c.email} {c.is_primary ? "(primary)" : ""}
              </li>
            ))}
          </ul>

          {canManage ? (
            <div className="grid gap-3 md:grid-cols-4">
              <Input
                label="Contact name"
                value={contact.name}
                onChange={(e) => setContact({ ...contact, name: e.target.value })}
              />
              <Input
                label="Contact email"
                value={contact.email}
                onChange={(e) => setContact({ ...contact, email: e.target.value })}
              />
              <Input
                label="Linked customer user ID"
                value={contact.user_id}
                onChange={(e) => setContact({ ...contact, user_id: e.target.value })}
                placeholder="Required for B2B storefront prices"
              />
              <div className="flex items-end">
                <Button
                  className="w-full"
                  onClick={() =>
                    void addCompanyContact(selected.id, {
                      name: contact.name,
                      email: contact.email,
                      user_id: contact.user_id ? Number(contact.user_id) : null,
                      is_primary: true,
                    })
                      .then(() => getCompany(selected.id))
                      .then((res) => {
                        selectCompany(res.data);
                        setContact({ name: "", email: "", user_id: "" });
                        pushToast({ title: "Contact added", tone: "success" });
                      })
                      .catch((err) =>
                        pushToast({
                          title: "Contact failed",
                          description: errorMessage(err),
                          tone: "error",
                        }),
                      )
                  }
                >
                  Add contact
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
