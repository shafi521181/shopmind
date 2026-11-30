import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Drawer } from "@/components/ui/Drawer";
import { Input } from "@/components/ui/Input";
import { KpiCard } from "@/components/ui/KpiCard";
import { Modal } from "@/components/ui/Modal";
import { SearchInput } from "@/components/ui/SearchInput";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  confirmMfa,
  createApiCredential,
  createWebhook,
  deleteWebhook,
  enrollMfa,
  fetchMfaStatus,
  fetchSystemHealth,
  getAuditEvent,
  listApiCredentials,
  listAuditEvents,
  listDevices,
  listIntegrationEvents,
  listSecurityEvents,
  listSessions,
  listWebhookDeliveries,
  listWebhooks,
  retryWebhookDelivery,
  reviewSecurityEvent,
  revokeApiCredential,
  revokeDevice,
  revokeUserSessions,
  rotateApiCredential,
  rotateWebhookSecret,
  updateWebhook,
} from "@/services/governance";

const API_SCOPE_OPTIONS = [
  "orders.read",
  "orders.write",
  "catalog.read",
  "inventory.read",
  "webhooks.read",
];

function redactSensitive(obj: unknown): unknown {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(redactSensitive);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (/secret|token|password|hash|key/i.test(k)) {
      out[k] = "[REDACTED]";
    } else {
      out[k] = redactSensitive(v);
    }
  }
  return out;
}

export function SecurityMfaPage() {
  const { pushToast } = useUi();
  const [enrolled, setEnrolled] = useState(false);
  const [factors, setFactors] = useState<Array<Record<string, unknown>>>([]);
  const [once, setOnce] = useState<Record<string, unknown> | null>(null);
  const [code, setCode] = useState("");

  const load = useCallback(() => {
    void fetchMfaStatus()
      .then((res) => {
        const d = res.data as { enrolled?: boolean; factors?: Array<Record<string, unknown>> };
        setEnrolled(Boolean(d.enrolled));
        setFactors(d.factors ?? []);
      })
      .catch((err) =>
        pushToast({ title: "MFA status failed", description: errorMessage(err), tone: "error" }),
      );
  }, [pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Settings", to: "/admin/settings" }, { label: "Security" }]}
        title="MFA enrollment & recovery"
        description="TOTP secrets and recovery codes are displayed once on enrollment and hashed server-side."
        actions={
          <Button
            onClick={() => {
              void enrollMfa("primary")
                .then((res) => {
                  setOnce(res.data);
                  pushToast({ title: "MFA enrollment started", tone: "success" });
                  load();
                })
                .catch((err) =>
                  pushToast({ title: "Enroll failed", description: errorMessage(err), tone: "error" }),
                );
            }}
          >
            Start MFA enrollment
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <KpiCard label="MFA protection" value={enrolled ? "Enrolled" : "Not enrolled"} />
        <KpiCard label="Registered factors" value={String(factors.length)} />
      </div>

      {once ? (
        <div className="surface-panel space-y-3 p-4 text-sm">
          <p className="font-semibold">Copy TOTP secret & recovery codes now (shown once)</p>
          <p className="font-mono text-xs break-all rounded bg-[var(--color-surface-low)] p-2">
            {String(once.otpauth_secret)}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {Array.isArray(once.recovery_codes)
              ? (once.recovery_codes as string[]).map((c) => (
                  <Badge key={c} tone="neutral">
                    <span className="font-mono">{c}</span>
                  </Badge>
                ))
              : null}
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <Input label="Verification code" value={code} onChange={(e) => setCode(e.target.value)} />
            <Button
              onClick={() => {
                void confirmMfa(Number(once.factor_id), code)
                  .then(() => {
                    pushToast({ title: "MFA confirmed", tone: "success" });
                    setOnce(null);
                    setCode("");
                    load();
                  })
                  .catch((err) =>
                    pushToast({ title: "Confirm failed", description: errorMessage(err), tone: "error" }),
                  );
              }}
            >
              Confirm MFA
            </Button>
          </div>
        </div>
      ) : null}

      <DataTable
        columns={[
          { id: "label", header: "Label", cell: (r) => String(r.label ?? "primary") },
          { id: "type", header: "Type", cell: (r) => String(r.type ?? "totp") },
          {
            id: "active",
            header: "Status",
            cell: (r) => <Badge tone={r.is_active ? "success" : "warn"}>{r.is_active ? "Active" : "Pending"}</Badge>,
          },
          {
            id: "conf",
            header: "Confirmed",
            cell: (r) => (r.confirmed_at ? new Date(String(r.confirmed_at)).toLocaleString() : "—"),
          },
        ]}
        rows={factors}
        rowKey={(r) => String(r.id)}
        emptyTitle="No MFA factors enrolled"
        emptyDescription="Click Start MFA enrollment to add TOTP authentication."
      />
    </div>
  );
}

export function SessionsDevicesPage() {
  const { user, hasPermission } = useAuth();
  const canManage = hasPermission("security.manage") || hasPermission("users.suspend");
  const { pushToast } = useUi();
  const [sessions, setSessions] = useState<Array<Record<string, unknown>>>([]);
  const [devices, setDevices] = useState<Array<Record<string, unknown>>>([]);
  const [confirmRevoke, setConfirmRevoke] = useState(false);

  const load = useCallback(() => {
    void Promise.all([listSessions(), listDevices()])
      .then(([s, d]) => {
        const sData = s.data as { tokens?: Array<Record<string, unknown>>; sessions?: Array<Record<string, unknown>> };
        setSessions(sData.tokens ?? sData.sessions ?? unwrapList(s.data));
        setDevices(unwrapList(d.data));
      })
      .catch((err) =>
        pushToast({ title: "Sessions failed", description: errorMessage(err), tone: "error" }),
      );
  }, [pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Settings", to: "/admin/settings" }, { label: "Sessions" }]}
        title="Sessions & trusted devices"
        description="Inspect active staff tokens and login devices. Revoking forces immediate re-authentication."
        actions={
          canManage && user ? (
            <Button variant="danger" onClick={() => setConfirmRevoke(true)}>
              Revoke all my sessions
            </Button>
          ) : null
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-2">
          <h2 className="text-sm font-semibold">Active API / SPA sessions</h2>
          <DataTable
            columns={[
              { id: "id", header: "ID", cell: (r) => `#${String(r.id ?? "—")}` },
              { id: "name", header: "Token / Session", cell: (r) => String(r.name ?? r.user_agent ?? "SPA session") },
              {
                id: "used",
                header: "Last used",
                cell: (r) => (r.last_used_at ? new Date(String(r.last_used_at)).toLocaleString() : "Active"),
              },
            ]}
            rows={sessions}
            rowKey={(r) => String(r.id ?? Math.random())}
            emptyTitle="Cookie session active"
            emptyDescription="Stateful SPA cookie sessions do not use personal access tokens."
          />
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold">Known login devices</h2>
          <DataTable
            columns={[
              { id: "dev", header: "Device", cell: (r) => String(r.label ?? r.user_agent ?? "Browser") },
              { id: "ip", header: "IP", cell: (r) => String(r.ip_address ?? "—") },
              {
                id: "seen",
                header: "Last seen",
                cell: (r) => (r.last_seen_at ? new Date(String(r.last_seen_at)).toLocaleString() : "—"),
              },
              {
                id: "act",
                header: "",
                cell: (r) =>
                  !r.revoked_at ? (
                    <Button
                      variant="ghost"
                      className="!px-2 !py-1 text-xs"
                      onClick={() => {
                        void revokeDevice(Number(r.id))
                          .then(() => {
                            pushToast({ title: "Device revoked", tone: "success" });
                            load();
                          })
                          .catch((err) =>
                            pushToast({ title: "Revoke failed", description: errorMessage(err), tone: "error" }),
                          );
                      }}
                    >
                      Revoke
                    </Button>
                  ) : (
                    <Badge tone="neutral">Revoked</Badge>
                  ),
              },
            ]}
            rows={devices}
            rowKey={(r) => String(r.id)}
            emptyTitle="No recorded devices"
          />
        </section>
      </div>

      <ConfirmDialog
        open={confirmRevoke}
        title="Revoke all sessions?"
        message="Forces re-authentication across all browsers and tokens."
        confirmLabel="Revoke sessions"
        danger
        onCancel={() => setConfirmRevoke(false)}
        onConfirm={() => {
          if (!user) return;
          setConfirmRevoke(false);
          void revokeUserSessions(user.id)
            .then(() => pushToast({ title: "Sessions revoked", tone: "success" }))
            .catch((err) =>
              pushToast({ title: "Revoke failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}

export function SecurityEventsPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission("security.manage");
  const { pushToast } = useUi();
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listSecurityEvents({ page: String(page) });
      const p = unwrapPaginator<Record<string, unknown>>(res);
      setRows(p.rows);
      setMeta(p.meta);
    } catch (err) {
      pushToast({ title: "Security events failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const columns: Column<Record<string, unknown>>[] = [
    { id: "id", header: "ID", cell: (r) => `#${String(r.id)}` },
    { id: "severity", header: "Severity", cell: (r) => <StatusBadge status={String(r.severity ?? "—")} /> },
    { id: "type", header: "Type", cell: (r) => String(r.event_type ?? "—") },
    { id: "summary", header: "Summary", cell: (r) => String(r.summary ?? "—") },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={String(r.status ?? "—")} /> },
    {
      id: "actions",
      header: "",
      cell: (r) =>
        canManage && r.status === "open" ? (
          <Button
            className="!px-2 !py-1 text-xs"
            onClick={() => {
              void reviewSecurityEvent(Number(r.id), { status: "resolved" })
                .then(() => {
                  pushToast({ title: "Event resolved", tone: "success" });
                  return load();
                })
                .catch((err) =>
                  pushToast({ title: "Review failed", description: errorMessage(err), tone: "error" }),
                );
            }}
          >
            Resolve
          </Button>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Settings", to: "/admin/settings" }, { label: "Security events" }]}
        title="Security event review"
        description="Suspicious activity, brute-force, and privilege probes."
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

export function AuditLogPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Record<string, unknown> | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), per_page: "25" };
      if (q) params.q = q;
      if (from) params.from = from;
      if (to) params.to = to;
      const res = await listAuditEvents(params);
      const p = unwrapPaginator<Record<string, unknown>>(res);
      setRows(p.rows);
      setMeta(p.meta);
    } catch (err) {
      pushToast({ title: "Audit load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [from, page, pushToast, q, to]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const columns: Column<Record<string, unknown>>[] = [
    { id: "id", header: "ID", cell: (r) => `#${String(r.id)}` },
    { id: "action", header: "Action", cell: (r) => <span className="font-mono text-xs">{String(r.action ?? "—")}</span> },
    {
      id: "subject",
      header: "Entity",
      cell: (r) => `${String(r.subject_type ?? "—").split("\\").pop()} #${String(r.subject_id ?? "")}`,
    },
    {
      id: "actor",
      header: "Actor",
      cell: (r) => {
        const actor = r.actor as { name?: string; email?: string } | undefined;
        return actor ? `${actor.name ?? "Staff"} (${actor.email ?? r.actor_user_id})` : String(r.actor_user_id ?? r.actor_type ?? "System");
      },
    },
    { id: "ip", header: "IP", cell: (r) => String(r.ip ?? "—") },
    {
      id: "when",
      header: "Occurred",
      cell: (r) => (r.occurred_at ? new Date(String(r.occurred_at)).toLocaleString() : "—"),
    },
    {
      id: "inspect",
      header: "",
      cell: (r) => (
        <Button
          variant="ghost"
          className="!px-2 !py-1 text-xs"
          onClick={() =>
            void getAuditEvent(Number(r.id))
              .then((res) => setSelected(res.data as Record<string, unknown>))
              .catch((err) =>
                pushToast({ title: "Inspect failed", description: errorMessage(err), tone: "error" }),
              )
          }
        >
          Details
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Settings", to: "/admin/settings" }, { label: "Audit" }]}
        title="Immutable audit log explorer"
        description="Append-only evidence across staff mutations, RBAC, catalog, CMS, inventory, orders, and settings. Secrets are masked."
      />
      <div className="surface-panel flex flex-wrap items-end gap-3 p-4">
        <SearchInput
          value={q}
          onChange={(e) => {
            setPage(1);
            setQ(e.target.value);
          }}
          placeholder="Search action or entity…"
        />
        <Input
          label="From"
          type="date"
          value={from}
          onChange={(e) => {
            setPage(1);
            setFrom(e.target.value);
          }}
        />
        <Input
          label="To"
          type="date"
          value={to}
          onChange={(e) => {
            setPage(1);
            setTo(e.target.value);
          }}
        />
        <Button variant="secondary" onClick={() => void load()}>
          Refresh
        </Button>
      </div>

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

      <Drawer
        open={selected != null}
        onClose={() => setSelected(null)}
        title={selected ? `Audit Event #${String(selected.id)}` : "Audit Event"}
      >
        {selected ? (
          <div className="space-y-3 text-xs">
            <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-low)] p-3 space-y-1">
              <p><span className="font-semibold">Action:</span> <span className="font-mono">{String(selected.action)}</span></p>
              <p><span className="font-semibold">Subject:</span> {String(selected.subject_type)} #{String(selected.subject_id)}</p>
              <p><span className="font-semibold">Actor ID:</span> {String(selected.actor_user_id ?? "System")}</p>
              <p><span className="font-semibold">IP:</span> {String(selected.ip ?? "—")}</p>
            </div>
            <div>
              <p className="mb-1 font-semibold">Before (sensitive fields masked)</p>
              <pre className="overflow-auto rounded border border-[var(--color-border)] p-2">
                {JSON.stringify(redactSensitive(selected.before), null, 2)}
              </pre>
            </div>
            <div>
              <p className="mb-1 font-semibold">After (sensitive fields masked)</p>
              <pre className="overflow-auto rounded border border-[var(--color-border)] p-2">
                {JSON.stringify(redactSensitive(selected.after), null, 2)}
              </pre>
            </div>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}

export function ApiCredentialsPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [secretOnce, setSecretOnce] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<Set<string>>(new Set(["orders.read"]));

  const load = useCallback(() => {
    void listApiCredentials()
      .then((res) => setRows(unwrapList(res.data)))
      .catch((err) =>
        pushToast({ title: "Credentials failed", description: errorMessage(err), tone: "error" }),
      );
  }, [pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Settings", to: "/admin/settings" }, { label: "API credentials" }]}
        title="API credential management"
        description="Scoped server-to-server keys. Secrets are shown once on create or rotate and hashed at rest."
      />
      <form
        className="surface-panel space-y-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void createApiCredential({ name, scopes: Array.from(scopes) })
            .then((res) => {
              setSecretOnce(String(res.data.secret ?? ""));
              pushToast({ title: "Credential created", tone: "success" });
              setName("");
              load();
            })
            .catch((err) =>
              pushToast({ title: "Create failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      >
        <div className="flex flex-wrap items-end gap-3">
          <Input label="Credential name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Button type="submit">Create credential</Button>
        </div>
        <div className="flex flex-wrap gap-3 text-xs">
          {API_SCOPE_OPTIONS.map((sc) => (
            <label key={sc} className="flex items-center gap-1.5 font-mono">
              <input
                type="checkbox"
                checked={scopes.has(sc)}
                onChange={(e) => {
                  const next = new Set(scopes);
                  if (e.target.checked) next.add(sc);
                  else next.delete(sc);
                  setScopes(next);
                }}
              />
              {sc}
            </label>
          ))}
        </div>
      </form>
      {secretOnce ? (
        <div className="surface-panel p-3 text-sm">
          <p className="font-medium">Secret (copy now — never displayed again)</p>
          <code className="break-all text-xs">{secretOnce}</code>
        </div>
      ) : null}
      <DataTable
        columns={[
          { id: "name", header: "Name", cell: (r) => String(r.name) },
          { id: "prefix", header: "Prefix", cell: (r) => <span className="font-mono text-xs">{String(r.key_prefix)}…</span> },
          {
            id: "scopes",
            header: "Scopes",
            cell: (r) => (Array.isArray(r.scopes) ? (r.scopes as string[]).join(", ") : "—"),
          },
          {
            id: "status",
            header: "Status",
            cell: (r) => (r.revoked_at ? <Badge tone="danger">Revoked</Badge> : <Badge tone="success">Active</Badge>),
          },
          {
            id: "act",
            header: "Actions",
            cell: (r) =>
              !r.revoked_at ? (
                <div className="flex gap-1.5">
                  <Button
                    variant="secondary"
                    className="!px-2 !py-1 text-xs"
                    onClick={() => {
                      void rotateApiCredential(Number(r.id))
                        .then((res) => {
                          setSecretOnce(String(res.data.secret ?? ""));
                          pushToast({ title: "Rotated", tone: "success" });
                          load();
                        })
                        .catch((err) =>
                          pushToast({ title: "Rotate failed", description: errorMessage(err), tone: "error" }),
                        );
                    }}
                  >
                    Rotate
                  </Button>
                  <Button
                    variant="danger"
                    className="!px-2 !py-1 text-xs"
                    onClick={() => {
                      void revokeApiCredential(Number(r.id))
                        .then(() => {
                          pushToast({ title: "Revoked", tone: "success" });
                          load();
                        })
                        .catch((err) =>
                          pushToast({ title: "Revoke failed", description: errorMessage(err), tone: "error" }),
                        );
                    }}
                  >
                    Revoke
                  </Button>
                </div>
              ) : (
                "—"
              ),
          },
        ]}
        rows={rows}
        rowKey={(r) => String(r.id)}
      />
    </div>
  );
}

export function WebhooksPage() {
  const { pushToast } = useUi();
  const [hooks, setHooks] = useState<Array<Record<string, unknown>>>([]);
  const [deliveries, setDeliveries] = useState<Array<Record<string, unknown>>>([]);
  const [delMeta, setDelMeta] = useState<ServerMeta | null>(null);
  const [delPage, setDelPage] = useState(1);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("https://example.com/hooks/shopmind");
  const [eventsCsv, setEventsCsv] = useState("order.placed,order.fulfilled");
  const [secretOnce, setSecretOnce] = useState<string | null>(null);
  const [editingHook, setEditingHook] = useState<{
    id: number;
    name: string;
    url: string;
    eventsCsv: string;
    is_active: boolean;
  } | null>(null);
  const [deleting, setDeleting] = useState<Record<string, unknown> | null>(null);

  const load = useCallback(async () => {
    try {
      const [w, d] = await Promise.all([listWebhooks(), listWebhookDeliveries({ page: String(delPage) })]);
      setHooks(unwrapList(w.data));
      const p = unwrapPaginator<Record<string, unknown>>(d);
      setDeliveries(p.rows);
      setDelMeta(p.meta);
    } catch (err) {
      pushToast({ title: "Webhooks failed", description: errorMessage(err), tone: "error" });
    }
  }, [delPage, pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Settings", to: "/admin/settings" }, { label: "Webhooks" }]}
        title="Webhooks & delivery logs"
        description="Manage outbound endpoints, rotate signing secrets, pause hooks, and retry failed deliveries."
      />
      <form
        className="surface-panel grid gap-3 p-4 md:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          const events = eventsCsv.split(",").map((s) => s.trim()).filter(Boolean);
          void createWebhook({ name, url, events: events.length ? events : ["order.placed"] })
            .then((res) => {
              setSecretOnce(String(res.data.secret ?? ""));
              pushToast({ title: "Webhook created", tone: "success" });
              setName("");
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Create failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      >
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <Input label="Endpoint URL" value={url} onChange={(e) => setUrl(e.target.value)} required />
        <Input label="Events (comma-separated)" value={eventsCsv} onChange={(e) => setEventsCsv(e.target.value)} required />
        <div className="flex items-end">
          <Button type="submit" className="w-full">Add webhook</Button>
        </div>
      </form>
      {secretOnce ? (
        <div className="surface-panel p-3 text-sm">
          <p className="font-medium">Signing secret (copy now — shown once)</p>
          <code className="break-all text-xs">{secretOnce}</code>
        </div>
      ) : null}

      <DataTable
        columns={[
          { id: "name", header: "Webhook", cell: (r) => String(r.name) },
          { id: "url", header: "Target URL", cell: (r) => <span className="font-mono text-xs">{String(r.url)}</span> },
          {
            id: "events",
            header: "Events",
            cell: (r) => (Array.isArray(r.events) ? (r.events as string[]).join(", ") : "—"),
          },
          {
            id: "active",
            header: "State",
            cell: (r) => <Badge tone={r.is_active ? "success" : "neutral"}>{r.is_active ? "Active" : "Paused"}</Badge>,
          },
          {
            id: "actions",
            header: "Controls",
            cell: (r) => (
              <div className="flex flex-wrap gap-1.5">
                <Button
                  variant="secondary"
                  className="!px-2 !py-1 text-xs"
                  onClick={() =>
                    setEditingHook({
                      id: Number(r.id),
                      name: String(r.name ?? ""),
                      url: String(r.url ?? ""),
                      eventsCsv: Array.isArray(r.events) ? (r.events as string[]).join(", ") : "",
                      is_active: Boolean(r.is_active),
                    })
                  }
                >
                  Edit
                </Button>
                <Button
                  variant="secondary"
                  className="!px-2 !py-1 text-xs"
                  onClick={() =>
                    void updateWebhook(Number(r.id), { is_active: !r.is_active })
                      .then(() => {
                        pushToast({ title: "Webhook updated", tone: "success" });
                        return load();
                      })
                      .catch((err) =>
                        pushToast({ title: "Update failed", description: errorMessage(err), tone: "error" }),
                      )
                  }
                >
                  {r.is_active ? "Pause" : "Enable"}
                </Button>
                <Button
                  variant="secondary"
                  className="!px-2 !py-1 text-xs"
                  onClick={() =>
                    void rotateWebhookSecret(Number(r.id))
                      .then((res) => {
                        setSecretOnce(res.data.secret);
                        pushToast({ title: "Secret rotated", tone: "success" });
                      })
                      .catch((err) =>
                        pushToast({ title: "Rotate failed", description: errorMessage(err), tone: "error" }),
                      )
                  }
                >
                  Rotate secret
                </Button>
                <Button
                  variant="danger"
                  className="!px-2 !py-1 text-xs"
                  onClick={() => setDeleting(r)}
                >
                  Delete
                </Button>
              </div>
            ),
          },
        ]}
        rows={hooks}
        rowKey={(r) => String(r.id)}
      />

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Webhook deliveries</h2>
        <DataTable
          columns={[
            { id: "id", header: "ID", cell: (r) => `#${String(r.id)}` },
            { id: "event", header: "Event", cell: (r) => String(r.event_type ?? "—") },
            { id: "status", header: "Status", cell: (r) => <StatusBadge status={String(r.status)} /> },
            { id: "code", header: "HTTP", cell: (r) => String(r.response_code ?? "—") },
            {
              id: "act",
              header: "",
              cell: (r) =>
                r.status === "failed" || r.status === "pending" ? (
                  <Button
                    variant="secondary"
                    className="!px-2 !py-1 text-xs"
                    onClick={() =>
                      void retryWebhookDelivery(Number(r.id))
                        .then(() => {
                          pushToast({ title: "Retry queued", tone: "success" });
                          return load();
                        })
                        .catch((err) =>
                          pushToast({ title: "Retry failed", description: errorMessage(err), tone: "error" }),
                        )
                    }
                  >
                    Retry
                  </Button>
                ) : (
                  "—"
                ),
            },
          ]}
          rows={deliveries}
          rowKey={(r) => String(r.id)}
          server={
            delMeta
              ? {
                  page: delMeta.current_page,
                  pageCount: delMeta.last_page,
                  total: delMeta.total,
                  pageSize: delMeta.per_page,
                  onPageChange: setDelPage,
                }
              : undefined
          }
        />
      </section>

      <Modal
        open={editingHook != null}
        onClose={() => setEditingHook(null)}
        title={editingHook ? `Edit Webhook: ${editingHook.name}` : "Edit Webhook"}
      >
        {editingHook ? (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const target = editingHook;
              const events = target.eventsCsv.split(",").map((s) => s.trim()).filter(Boolean);
              void updateWebhook(target.id, {
                name: target.name,
                url: target.url,
                events: events.length ? events : ["order.placed"],
                is_active: target.is_active,
              })
                .then(() => {
                  setEditingHook(null);
                  pushToast({ title: "Webhook updated", tone: "success" });
                  return load();
                })
                .catch((err) =>
                  pushToast({ title: "Update failed", description: errorMessage(err), tone: "error" }),
                );
            }}
          >
            <Input
              label="Name"
              value={editingHook.name}
              onChange={(e) => setEditingHook({ ...editingHook, name: e.target.value })}
              required
            />
            <Input
              label="Endpoint URL"
              value={editingHook.url}
              onChange={(e) => setEditingHook({ ...editingHook, url: e.target.value })}
              required
            />
            <Input
              label="Events (comma-separated)"
              value={editingHook.eventsCsv}
              onChange={(e) => setEditingHook({ ...editingHook, eventsCsv: e.target.value })}
              required
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editingHook.is_active}
                onChange={(e) => setEditingHook({ ...editingHook, is_active: e.target.checked })}
              />
              Active
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setEditingHook(null)}>
                Cancel
              </Button>
              <Button type="submit">Save webhook</Button>
            </div>
          </form>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={deleting != null}
        title="Delete webhook?"
        message={deleting ? `Delete webhook "${String(deleting.name)}"?` : ""}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          const id = Number(deleting.id);
          setDeleting(null);
          void deleteWebhook(id)
            .then(() => {
              pushToast({ title: "Webhook deleted", tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Delete failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}

export function IntegrationsPage() {
  const { pushToast } = useUi();
  const [events, setEvents] = useState<Array<Record<string, unknown>>>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [health, setHealth] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [e, h] = await Promise.all([listIntegrationEvents({ page: String(page) }), fetchSystemHealth()]);
      const p = unwrapPaginator<Record<string, unknown>>(e);
      setEvents(p.rows);
      setMeta(p.meta);
      setHealth(h.data);
    } catch (err) {
      pushToast({ title: "Integrations failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Settings", to: "/admin/settings" }, { label: "Integrations" }]}
        title="Integrations & event bus"
        description="Channel readiness and outbound integration event queue."
      />
      {health ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard label="Database" value={String(health.database ?? "ok").toUpperCase()} />
          <KpiCard label="Mail channel" value={health.mail_configured ? "Configured" : "Log / Sandbox"} />
          <KpiCard label="SMS / WhatsApp" value={health.sms_configured || health.whatsapp_configured ? "Partial" : "Not configured"} />
          <KpiCard label="Failed webhooks" value={String(health.failed_webhook_deliveries ?? 0)} />
        </div>
      ) : null}
      <DataTable
        columns={[
          { id: "id", header: "ID", cell: (r) => `#${String(r.id)}` },
          { id: "topic", header: "Topic", cell: (r) => <span className="font-mono text-xs">{String(r.topic ?? "—")}</span> },
          { id: "status", header: "Status", cell: (r) => <StatusBadge status={String(r.status ?? "—")} /> },
          {
            id: "when",
            header: "Created",
            cell: (r) => (r.created_at ? new Date(String(r.created_at)).toLocaleString() : "—"),
          },
        ]}
        rows={events}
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
