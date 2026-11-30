import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { formatMinor } from "@/lib/money";
import {
  addCustomerNote,
  createCustomerAddress,
  deleteCustomerAddress,
  getConsents,
  getCustomer360,
  recordConsent,
  setCustomerStatus,
  setLifecycle,
  updateCustomerProfile,
  type ConsentRecord,
} from "@/services/crm";

export function Customer360Page() {
  const { customerId = "" } = useParams();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("crm.manage");
  const { pushToast } = useUi();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [lifecycle, setLifecycleStage] = useState("active");
  const [consentPurpose, setConsentPurpose] = useState("marketing_email");
  const [consentStatus, setConsentStatus] = useState<"granted" | "revoked">("granted");
  const [confirmConsent, setConfirmConsent] = useState(false);
  const [confirmStatus, setConfirmStatus] = useState<"active" | "suspended" | null>(null);
  const [noteInput, setNoteInput] = useState("");
  const [addrForm, setAddrForm] = useState({
    label: "Home",
    name: "",
    phone: "",
    line1: "",
    district: "Dhaka",
    division: "Dhaka",
  });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!customerId) return;
    setLoading(true);
    try {
      const [profile, c] = await Promise.all([getCustomer360(customerId), getConsents(customerId)]);
      setData(profile.data);
      const consentPayload = c.data;
      setConsents(
        Array.isArray(consentPayload) ? consentPayload : unwrapList<ConsentRecord>(consentPayload),
      );
      const p = profile.data.profile as
        | { display_name?: string; lifecycle_stage?: string; tags?: string[] }
        | undefined;
      setDisplayName(p?.display_name ?? "");
      setLifecycleStage(p?.lifecycle_stage ?? "active");
      setTagsInput((p?.tags ?? []).join(", "));
    } catch (err) {
      pushToast({ title: "360 load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [customerId, pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  if (loading) {
    return (
      <div className="surface-panel p-6">
        <Spinner label="Loading customer 360…" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="surface-panel p-6 text-sm">
        Customer not found. <Link to="/customers">Back</Link>
      </div>
    );
  }

  const user = data.user as { email?: string; name?: string; phone?: string; status?: string } | undefined;
  const userStatus = typeof user?.status === "string" ? user.status : "active";
  const stats = data.order_stats as { count?: number; lifetime_spend_minor?: number } | undefined;
  const orders = unwrapList<Record<string, unknown>>(data.orders ?? data.recent_orders);
  const addresses = unwrapList<Record<string, unknown>>(data.addresses);
  const notes = unwrapList<Record<string, unknown>>(data.notes);
  const tickets = unwrapList<Record<string, unknown>>(data.tickets ?? data.support_tickets);
  const conversations = unwrapList<Record<string, unknown>>(data.conversations);
  const segments = unwrapList<Record<string, unknown>>(data.segments);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[
          { label: "Customers", to: "/customers" },
          { label: user?.name ?? `#${customerId}` },
        ]}
        title={displayName || user?.name || `Customer #${customerId}`}
        description="Profile, lifecycle, addresses, order history, consents, and internal notes."
        actions={
          <>
            <StatusBadge status={lifecycle} />
            <StatusBadge status={userStatus} />
            {canManage ? (
              <Button
                variant={userStatus === "suspended" ? "secondary" : "danger"}
                onClick={() => setConfirmStatus(userStatus === "suspended" ? "active" : "suspended")}
              >
                {userStatus === "suspended" ? "Activate account" : "Suspend account"}
              </Button>
            ) : null}
          </>
        }
      />

      <section className="surface-panel grid gap-3 p-4 md:grid-cols-4">
        <div>
          <p className="text-xs uppercase text-muted">Email</p>
          <p className="font-medium">{user?.email ?? "—"}</p>
        </div>
        <div>
          <p className="text-xs uppercase text-muted">Phone</p>
          <p>{user?.phone ?? "—"}</p>
        </div>
        <div>
          <p className="text-xs uppercase text-muted">Orders</p>
          <p className="font-semibold">{stats?.count ?? orders.length}</p>
        </div>
        <div>
          <p className="text-xs uppercase text-muted">Lifetime spend</p>
          <p className="font-semibold">{formatMinor(stats?.lifetime_spend_minor ?? 0, "BDT")}</p>
        </div>
      </section>

      {canManage ? (
        <section className="surface-panel grid gap-3 p-4 md:grid-cols-4">
          <Input label="Display name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          <Select label="Lifecycle" value={lifecycle} onChange={(e) => setLifecycleStage(e.target.value)}>
            <option value="lead">Lead</option>
            <option value="active">Active</option>
            <option value="at_risk">At risk</option>
            <option value="churned">Churned</option>
            <option value="vip">VIP</option>
          </Select>
          <Input
            label="Tags (comma-separated)"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="vip, wholesale"
          />
          <div className="flex items-end">
            <Button
              className="w-full"
              disabled={busy}
              onClick={() =>
                void (async () => {
                  setBusy(true);
                  try {
                    const tags = tagsInput
                      .split(",")
                      .map((t) => t.trim())
                      .filter(Boolean);
                    await updateCustomerProfile(customerId, { display_name: displayName, tags });
                    await setLifecycle(customerId, lifecycle);
                    pushToast({ title: "Profile updated", tone: "success" });
                    await load();
                  } catch (err) {
                    pushToast({ title: "Update failed", description: errorMessage(err), tone: "error" });
                  } finally {
                    setBusy(false);
                  }
                })()
              }
            >
              Save profile
            </Button>
          </div>
        </section>
      ) : null}

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="surface-panel space-y-3 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Addresses</h2>
          {addresses.length === 0 ? (
            <p className="text-sm text-muted">No saved addresses.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {addresses.map((a) => (
                <li key={String(a.id)} className="flex items-start justify-between gap-2 rounded border border-[var(--color-border)] p-2">
                  <div>
                    <p className="font-medium">
                      {String(a.label ?? "Address")} · {String(a.name ?? "")}
                    </p>
                    <p className="text-xs text-muted">{String(a.phone ?? "")}</p>
                    <p className="text-xs">
                      {[a.line1, a.area, a.district, a.division].filter(Boolean).map(String).join(", ")}
                    </p>
                  </div>
                  {canManage ? (
                    <Button
                      variant="ghost"
                      className="text-xs text-red-600"
                      onClick={() =>
                        void deleteCustomerAddress(customerId, Number(a.id))
                          .then(() => load())
                          .catch((err) =>
                            pushToast({ title: "Delete failed", description: errorMessage(err), tone: "error" }),
                          )
                      }
                    >
                      Remove
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {canManage ? (
            <div className="grid gap-2 border-t border-[var(--color-border)] pt-3 sm:grid-cols-2">
              <Input
                placeholder="Recipient name"
                value={addrForm.name}
                onChange={(e) => setAddrForm({ ...addrForm, name: e.target.value })}
              />
              <Input
                placeholder="Phone"
                value={addrForm.phone}
                onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
              />
              <Input
                placeholder="Street line 1"
                value={addrForm.line1}
                onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
              />
              <Input
                placeholder="District"
                value={addrForm.district}
                onChange={(e) => setAddrForm({ ...addrForm, district: e.target.value })}
              />
              <Button
                variant="secondary"
                disabled={busy || !addrForm.name || !addrForm.line1}
                onClick={() =>
                  void createCustomerAddress(customerId, addrForm)
                    .then(() => {
                      setAddrForm({ label: "Home", name: "", phone: "", line1: "", district: "Dhaka", division: "Dhaka" });
                      pushToast({ title: "Address added", tone: "success" });
                      return load();
                    })
                    .catch((err) =>
                      pushToast({ title: "Address failed", description: errorMessage(err), tone: "error" }),
                    )
                }
              >
                Add address
              </Button>
            </div>
          ) : null}
        </div>

        <div className="surface-panel space-y-3 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Internal notes</h2>
          {canManage ? (
            <div className="flex gap-2">
              <Input
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Add CRM note..."
              />
              <Button
                disabled={busy || !noteInput.trim()}
                onClick={() =>
                  void addCustomerNote(customerId, noteInput.trim())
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
                Add
              </Button>
            </div>
          ) : null}
          {notes.length === 0 ? (
            <p className="text-sm text-muted">No internal notes.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {notes.map((n) => (
                <li key={String(n.id)} className="rounded border border-[var(--color-border)] p-2">
                  <p>{String(n.note ?? "")}</p>
                  <p className="text-xs text-muted">
                    {((n.author as { name?: string } | undefined)?.name) ?? "Staff"} ·{" "}
                    {n.created_at ? new Date(String(n.created_at)).toLocaleString() : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="surface-panel space-y-3 p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Consent management</h2>
        <ul className="space-y-1 text-sm">
          {consents.length === 0 ? (
            <li className="text-muted">No consent records.</li>
          ) : (
            consents.map((c, idx) => (
              <li key={idx} className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{c.purpose}</span>
                <StatusBadge status={c.status} />
                <span className="text-xs text-muted">{c.source}</span>
              </li>
            ))
          )}
        </ul>
        {canManage ? (
          <div className="flex flex-wrap items-end gap-2">
            <Select label="Purpose" value={consentPurpose} onChange={(e) => setConsentPurpose(e.target.value)}>
              <option value="marketing_email">Marketing email</option>
              <option value="marketing_sms">Marketing SMS</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="personalization">Personalization</option>
              <option value="terms">Terms</option>
            </Select>
            <Select
              label="Status"
              value={consentStatus}
              onChange={(e) => setConsentStatus(e.target.value as "granted" | "revoked")}
            >
              <option value="granted">Granted</option>
              <option value="revoked">Revoked</option>
            </Select>
            <Button disabled={busy} onClick={() => setConfirmConsent(true)}>
              Record consent
            </Button>
          </div>
        ) : null}
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="surface-panel space-y-2 p-4">
          <h3 className="text-sm font-semibold">Orders</h3>
          {orders.length === 0 ? (
            <p className="text-sm text-muted">None.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {orders.slice(0, 10).map((o, i) => (
                <li key={i} className="flex items-center justify-between gap-2">
                  <Link className="font-medium text-[var(--color-primary)] hover:underline" to={`/commerce/orders/${String(o.order_number)}`}>
                    {String(o.order_number)}
                  </Link>
                  <span className="text-xs text-muted">
                    {String(o.status ?? "")} · {formatMinor(Number(o.total_amount_minor ?? 0), String(o.currency_code ?? "BDT"))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="surface-panel space-y-2 p-4">
          <h3 className="text-sm font-semibold">Tickets & Segments</h3>
          {segments.length > 0 ? (
            <p className="text-xs text-muted">
              Segments: {segments.map((s) => String(s.name ?? s.code ?? "")).join(", ")}
            </p>
          ) : null}
          {tickets.length === 0 ? (
            <p className="text-sm text-muted">No support tickets.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {tickets.slice(0, 8).map((t, i) => (
                <li key={i}>
                  <Link className="text-[var(--color-ai-violet)]" to={`/customers/support/${String(t.id)}`}>
                    #{String(t.id)} {String(t.subject ?? "")}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="surface-panel space-y-2 p-4">
          <h3 className="text-sm font-semibold">Conversation history</h3>
          {conversations.length === 0 ? (
            <p className="text-sm text-muted">No conversations.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {conversations.slice(0, 8).map((c, i) => (
                <li key={i}>
                  <Link className="text-[var(--color-ai-violet)]" to={`/customers/inbox/${String(c.id)}`}>
                    #{String(c.id)} {String(c.channel ?? "")} ({String(c.status ?? "")})
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={confirmConsent}
        title="Record consent change?"
        message={`Set ${consentPurpose} to ${consentStatus}.`}
        confirmLabel="Record"
        onCancel={() => setConfirmConsent(false)}
        onConfirm={() => {
          setConfirmConsent(false);
          void (async () => {
            setBusy(true);
            try {
              await recordConsent(customerId, { purpose: consentPurpose, status: consentStatus, source: "admin" });
              pushToast({ title: "Consent recorded", tone: "success" });
              await load();
            } catch (err) {
              pushToast({ title: "Consent failed", description: errorMessage(err), tone: "error" });
            } finally {
              setBusy(false);
            }
          })();
        }}
      />

      <ConfirmDialog
        open={confirmStatus != null}
        title={`${confirmStatus === "suspended" ? "Suspend" : "Activate"} customer account?`}
        message="Suspending invalidates active customer sessions."
        confirmLabel="Confirm"
        danger={confirmStatus === "suspended"}
        onCancel={() => setConfirmStatus(null)}
        onConfirm={() => {
          const next = confirmStatus;
          setConfirmStatus(null);
          if (!next) return;
          void setCustomerStatus(customerId, next)
            .then(() => {
              pushToast({ title: `Account ${next}`, tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Status change failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
