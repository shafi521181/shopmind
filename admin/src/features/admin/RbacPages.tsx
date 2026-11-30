import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { KpiCard } from "@/components/ui/KpiCard";
import { Modal } from "@/components/ui/Modal";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { formatCount } from "@/lib/money";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  createApprovalPolicy,
  createRbacRole,
  decideApproval,
  deleteRbacRole,
  fetchAccessReviews,
  fetchPermissionCatalog,
  fetchPermissionMatrix,
  fetchRbacRoles,
  fetchSeparationOfDuties,
  listApprovalPolicies,
  listApprovalQueue,
  listStaff,
  previewPermissions,
  updateRbacRole,
  type StaffUser,
} from "@/services/governance";

type RbacPermissionDef = {
  id: number;
  slug: string;
  name?: string;
  group?: string;
};

type RbacRoleRow = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  is_system?: boolean;
  hierarchy_rank?: number;
  users_count?: number;
  permissions?: Array<{ id: number; slug: string; name?: string }>;
};

function parseDatabasePermissions(cat: Record<string, unknown>): RbacPermissionDef[] {
  const dbList = cat.database_permissions;
  if (Array.isArray(dbList)) {
    return dbList
      .map((p) => ({
        id: Number((p as { id?: number }).id),
        slug: String((p as { slug?: string }).slug ?? ""),
        name: (p as { name?: string }).name,
        group: (p as { group?: string }).group,
      }))
      .filter((p) => p.id > 0 && p.slug)
      .sort((a, b) => a.slug.localeCompare(b.slug));
  }
  return [];
}

function RoleForm({
  mode,
  initial,
  catalogPermissions,
  busy = false,
  onSubmit,
  onCancel,
}: {
  mode: "create" | "edit";
  initial?: RbacRoleRow | null;
  catalogPermissions: RbacPermissionDef[];
  busy?: boolean;
  onSubmit: (payload: {
    name: string;
    description: string | null;
    permission_ids: number[];
  }) => Promise<void> | void;
  onCancel: () => void;
}) {
  const isLockedAdmin = mode === "edit" && initial?.slug === "admin";
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(
    () => new Set((initial?.permissions ?? []).map((p) => p.id).filter((id) => id > 0)),
  );

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        void onSubmit({
          name: name.trim(),
          description: description.trim() || null,
          permission_ids: Array.from(selectedIds),
        });
      }}
    >
      {isLockedAdmin ? (
        <p className="rounded-[var(--radius-md)] bg-[var(--color-warning-soft)] p-3 text-xs text-[var(--color-warning)]">
          System administrator permissions are locked to preserve platform recovery access.
        </p>
      ) : (
        <p className="rounded-[var(--radius-md)] bg-[var(--color-surface-low)] p-3 text-xs text-muted">
          You may only grant permissions that your own account holds. Changes are audited.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Role name *" value={name} onChange={(e) => setName(e.target.value)} required />
        <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="max-h-72 space-y-1.5 overflow-y-auto rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
        {catalogPermissions.length === 0 ? (
          <p className="text-xs text-muted">No assignable permissions found in catalog.</p>
        ) : (
          catalogPermissions.map((perm) => (
            <label key={perm.id} className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                disabled={isLockedAdmin}
                checked={selectedIds.has(perm.id)}
                onChange={(e) => {
                  const next = new Set(selectedIds);
                  if (e.target.checked) next.add(perm.id);
                  else next.delete(perm.id);
                  setSelectedIds(next);
                }}
              />
              <span className="font-mono">{perm.slug}</span>
              {perm.name ? <span className="text-muted">· {perm.name}</span> : null}
            </label>
          ))
        )}
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy || isLockedAdmin || !name.trim()}>
          {mode === "create" ? "Create role" : "Save permissions"}
        </Button>
      </div>
    </form>
  );
}

export function RolesPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission("settings.manage");
  const { pushToast } = useUi();
  const [roles, setRoles] = useState<RbacRoleRow[]>([]);
  const [catalogPerms, setCatalogPerms] = useState<RbacPermissionDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [roleModal, setRoleModal] = useState<{
    mode: "create" | "edit";
    role: RbacRoleRow | null;
  } | null>(null);
  const [deleting, setDeleting] = useState<RbacRoleRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rRes, cRes] = await Promise.all([fetchRbacRoles(), fetchPermissionCatalog()]);
      setRoles(unwrapList<RbacRoleRow>(rRes.data));
      setCatalogPerms(parseDatabasePermissions(cRes.data));
    } catch (err) {
      pushToast({ title: "Roles failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  async function handleRoleSubmit(payload: {
    name: string;
    description: string | null;
    permission_ids: number[];
  }) {
    if (!roleModal) return;
    setBusy(true);
    try {
      if (roleModal.mode === "edit" && roleModal.role) {
        await updateRbacRole(roleModal.role.id, payload);
        pushToast({ title: "Role updated", tone: "success" });
      } else {
        await createRbacRole(payload);
        pushToast({ title: "Role created", tone: "success" });
      }
      setRoleModal(null);
      await load();
    } catch (err) {
      pushToast({
        title: roleModal.mode === "edit" ? "Update failed" : "Create role failed",
        description: errorMessage(err),
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<RbacRoleRow>[] = [
    {
      id: "name",
      header: "Role",
      cell: (r) => (
        <div>
          <p className="font-semibold">{r.name}</p>
          <p className="font-mono text-xs text-muted">{r.slug}</p>
        </div>
      ),
    },
    {
      id: "type",
      header: "Scope",
      cell: (r) =>
        r.is_system ? <Badge tone="neutral">System</Badge> : <Badge tone="success">Custom</Badge>,
    },
    {
      id: "perms",
      header: "Permissions",
      cell: (r) => formatCount(r.permissions?.length ?? 0),
    },
    {
      id: "users",
      header: "Assigned staff",
      cell: (r) => formatCount(r.users_count ?? 0),
    },
    {
      id: "desc",
      header: "Description",
      cell: (r) => r.description ?? "—",
    },
    {
      id: "actions",
      header: "Actions",
      cell: (r) =>
        canManage ? (
          <div className="flex flex-wrap gap-1.5">
            <Button
              variant="secondary"
              className="!px-2 !py-1 text-xs"
              onClick={() => setRoleModal({ mode: "edit", role: r })}
            >
              Permissions
            </Button>
            {!r.is_system ? (
              <Button
                variant="danger"
                className="!px-2 !py-1 text-xs"
                onClick={() => setDeleting(r)}
              >
                Delete
              </Button>
            ) : null}
          </div>
        ) : (
          <span className="text-xs text-muted">Read-only</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Staff", to: "/admin/users" }, { label: "Roles" }]}
        title="Roles & permission directory"
        description="RBAC roles enforced server-side. Create & edit use the same database permission catalog."
        actions={
          canManage ? (
            <Button onClick={() => setRoleModal({ mode: "create", role: null })}>
              + Create custom role
            </Button>
          ) : undefined
        }
      />

      <DataTable columns={columns} rows={roles} rowKey={(r) => r.id} loading={loading} />

      <Modal
        open={roleModal != null}
        onClose={() => setRoleModal(null)}
        title={
          roleModal?.mode === "edit" && roleModal.role
            ? `Edit Role: ${roleModal.role.name}`
            : "Create Custom Role"
        }
      >
        {roleModal ? (
          <RoleForm
            key={roleModal.role ? `edit-${roleModal.role.id}` : "create"}
            mode={roleModal.mode}
            initial={roleModal.role}
            catalogPermissions={catalogPerms}
            busy={busy}
            onSubmit={handleRoleSubmit}
            onCancel={() => setRoleModal(null)}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={deleting != null}
        title="Delete custom role?"
        message={
          deleting
            ? `Delete role "${deleting.name}"? Roles assigned to active staff cannot be deleted.`
            : ""
        }
        confirmLabel="Delete role"
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          const id = deleting.id;
          setDeleting(null);
          void deleteRbacRole(id)
            .then(() => {
              pushToast({ title: "Role deleted", tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Delete blocked", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}

export function PermissionMatrixPage() {
  const { pushToast } = useUi();
  const [matrix, setMatrix] = useState<Record<string, string[]>>({});
  const [allPerms, setAllPerms] = useState<string[]>([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void Promise.all([fetchPermissionMatrix(), fetchPermissionCatalog()])
      .then(([m, c]) => {
        const mMap = (m.data?.matrix ?? {}) as Record<string, string[]>;
        setMatrix(mMap);
        const union = new Set<string>(parseDatabasePermissions(c.data).map((p) => p.slug));
        Object.values(mMap).forEach((arr) => arr.forEach((p) => union.add(p)));
        setAllPerms(Array.from(union).sort());
      })
      .catch((err) =>
        pushToast({ title: "Matrix failed", description: errorMessage(err), tone: "error" }),
      )
      .finally(() => setLoading(false));
  }, [pushToast]);

  const roleKeys = Object.keys(matrix);
  const rows = useMemo(
    () =>
      allPerms
        .filter((p) => !filter || p.toLowerCase().includes(filter.toLowerCase()))
        .map((perm) => ({ perm })),
    [allPerms, filter],
  );

  const columns: Column<{ perm: string }>[] = [
    {
      id: "perm",
      header: "Permission",
      cell: (r) => <span className="font-mono text-xs font-medium">{r.perm}</span>,
    },
    ...roleKeys.map((rk) => ({
      id: rk,
      header: rk.toUpperCase(),
      cell: (r: { perm: string }) =>
        matrix[rk]?.includes(r.perm) ? (
          <Badge tone="success">Allowed</Badge>
        ) : (
          <span className="text-xs text-muted">—</span>
        ),
    })),
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Staff", to: "/admin/users" }, { label: "Matrix" }]}
        title="Permission matrix"
        description="Default-deny permission grid across built-in staff roles."
        actions={
          <SearchInput
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter permission slug…"
          />
        }
      />
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => r.perm}
        loading={loading}
        pageSize={50}
      />
    </div>
  );
}

export function EffectivePermissionsPage() {
  const { pushToast } = useUi();
  const [role, setRole] = useState("support");
  const [userId, setUserId] = useState("");
  const [staffList, setStaffList] = useState<StaffUser[]>([]);
  const [perms, setPerms] = useState<string[] | null>(null);
  const [metaInfo, setMetaInfo] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    void listStaff({ per_page: "50" })
      .then((res) => setStaffList(unwrapPaginator<StaffUser>(res).rows))
      .catch(() => undefined);
  }, []);

  function runPreview() {
    const body: Record<string, unknown> = userId
      ? { user_id: Number(userId) }
      : { staff_role: role };
    void previewPermissions(body)
      .then((res) => {
        const d = res.data as { effective_permissions?: string[]; permissions?: string[] };
        setPerms((d.effective_permissions ?? d.permissions ?? []).slice().sort());
        setMetaInfo(res.data);
      })
      .catch((err) =>
        pushToast({ title: "Preview failed", description: errorMessage(err), tone: "error" }),
      );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Staff", to: "/admin/users" }, { label: "Effective permissions" }]}
        title="Effective permission inspector"
        description="Resolve combined permissions from StaffRole plus custom RBAC roles for any staff role or user."
      />
      <div className="surface-panel flex flex-wrap items-end gap-3 p-4">
        <Select
          label="Staff account (optional)"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
        >
          <option value="">Preview by built-in role…</option>
          {staffList.map((u) => (
            <option key={u.id} value={String(u.id)}>
              {u.name} ({u.staff_role})
            </option>
          ))}
        </Select>
        {!userId ? (
          <Select label="Staff role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="support">Support</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </Select>
        ) : null}
        <Button onClick={runPreview}>Compute effective permissions</Button>
      </div>

      {perms ? (
        <section className="surface-panel space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">
              Effective permissions ({formatCount(perms.length)})
            </h2>
            {metaInfo?.staff_role ? (
              <Badge tone="neutral">Role: {String(metaInfo.staff_role)}</Badge>
            ) : null}
          </div>
          {perms.length === 0 ? (
            <p className="text-sm text-muted">No permissions granted (default deny).</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {perms.map((p) => (
                <Badge key={p} tone="success">
                  <span className="font-mono">{p}</span>
                </Badge>
              ))}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}

export function AccessReviewsPage() {
  const { pushToast } = useUi();
  const [candidates, setCandidates] = useState<Array<Record<string, unknown>>>([]);
  const [summary, setSummary] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetchAccessReviews()
      .then((res) => {
        const d = res.data as {
          reviews?: Array<Record<string, unknown>>;
          candidates?: Array<Record<string, unknown>>;
          accounts?: Array<Record<string, unknown>>;
          summary?: Record<string, unknown>;
        };
        setCandidates(d.reviews ?? d.candidates ?? d.accounts ?? unwrapList(res.data));
        setSummary(d.summary ?? null);
      })
      .catch((err) =>
        pushToast({ title: "Access reviews failed", description: errorMessage(err), tone: "error" }),
      )
      .finally(() => setLoading(false));
  }, [pushToast]);

  const columns: Column<Record<string, unknown>>[] = [
    { id: "name", header: "Staff", cell: (r) => String(r.name ?? `#${r.user_id ?? r.id ?? "—"}`) },
    { id: "role", header: "Role", cell: (r) => String(r.staff_role ?? "—") },
    {
      id: "perms",
      header: "Permissions",
      cell: (r) => String(r.permission_count ?? "—"),
    },
    {
      id: "login",
      header: "Last login",
      cell: (r) => (r.last_login_at ? new Date(String(r.last_login_at)).toLocaleString() : "Never"),
    },
    {
      id: "reason",
      header: "Review status",
      cell: (r) =>
        r.review_due ? (
          <Badge tone="warn">Review due</Badge>
        ) : (
          <Badge tone="success">Current</Badge>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Staff", to: "/admin/users" }, { label: "Access reviews" }]}
        title="Periodic access reviews"
        description="Highlights dormant or elevated accounts for periodic privilege recertification."
      />
      {summary ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {Object.entries(summary).map(([k, v]) => (
            <KpiCard key={k} label={k.replace(/_/g, " ")} value={String(v)} />
          ))}
        </div>
      ) : null}
      <DataTable
        columns={columns}
        rows={candidates}
        rowKey={(r) => String(r.user_id ?? r.id ?? r.name)}
        loading={loading}
        emptyTitle="No access review flags"
        emptyDescription="All active staff accounts are within normal login windows."
      />
    </div>
  );
}

export function SeparationOfDutiesPage() {
  const { pushToast } = useUi();
  const [rules, setRules] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetchSeparationOfDuties()
      .then((res) => {
        const d = res.data as {
          rules?: Array<Record<string, unknown>>;
          conflicts?: Array<Record<string, unknown>>;
        };
        setRules(d.rules ?? d.conflicts ?? unwrapList(res.data));
      })
      .catch((err) =>
        pushToast({ title: "SoD failed", description: errorMessage(err), tone: "error" }),
      )
      .finally(() => setLoading(false));
  }, [pushToast]);

  const columns: Column<Record<string, unknown>>[] = [
    { id: "rule", header: "Control", cell: (r) => String(r.rule ?? r.name ?? "SoD rule") },
    {
      id: "perms",
      header: "Conflicting permissions",
      cell: (r) =>
        Array.isArray(r.pair)
          ? (r.pair as string[]).join(" ↔ ")
          : Array.isArray(r.permissions)
            ? (r.permissions as string[]).join(" ↔ ")
            : `${String(r.left ?? "—")} ↔ ${String(r.right ?? "—")}`,
    },
    {
      id: "enforced",
      header: "Enforcement",
      cell: (r) => <Badge tone="success">{r.enforced === false ? "Advisory" : "Enforced"}</Badge>,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Staff", to: "/admin/users" }, { label: "SoD" }]}
        title="Separation-of-duties controls"
        description="Maker-checker controls preventing self-approval on sensitive finance, inventory, and governance actions."
      />
      <DataTable
        columns={columns}
        rows={rules}
        rowKey={(r) => String(r.id ?? r.rule ?? r.name ?? (Array.isArray(r.pair) ? r.pair.join("|") : JSON.stringify(r)))}
        loading={loading}
      />
    </div>
  );
}

export function ApprovalPoliciesPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission("settings.manage");
  const { pushToast } = useUi();
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [workflow, setWorkflow] = useState("finance.write_off");
  const [mode, setMode] = useState("sequential");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listApprovalPolicies();
      setRows(unwrapList<Record<string, unknown>>(res.data));
    } catch (err) {
      pushToast({ title: "Policies failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const columns: Column<Record<string, unknown>>[] = [
    { id: "name", header: "Policy", cell: (r) => String(r.name ?? "—") },
    { id: "wf", header: "Workflow", cell: (r) => <span className="font-mono text-xs">{String(r.workflow ?? "—")}</span> },
    { id: "mode", header: "Mode", cell: (r) => <Badge tone="neutral">{String(r.mode ?? "sequential")}</Badge> },
    {
      id: "maker",
      header: "Forbid self-approve",
      cell: (r) => (r.forbid_self_approval ? <Badge tone="success">Yes</Badge> : "No"),
    },
    {
      id: "step",
      header: "Step-up auth",
      cell: (r) => (r.requires_step_up ? <Badge tone="warn">Required</Badge> : "Optional"),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Staff", to: "/admin/users" }, { label: "Approval policies" }]}
        title="Approval policy builder"
        description="Sequential or parallel maker-checker rules with optional step-up authentication."
      />
      {canManage ? (
        <form
          className="surface-panel flex flex-wrap items-end gap-3 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void createApprovalPolicy({
              name,
              workflow,
              mode,
              forbid_self_approval: true,
              requires_step_up: mode === "sequential",
              steps: [{ step_order: 1, approver_permission: "finance.approve", min_approvals: 1 }],
            })
              .then(() => {
                pushToast({ title: "Policy created", tone: "success" });
                setName("");
                return load();
              })
              .catch((err) =>
                pushToast({ title: "Policy failed", description: errorMessage(err), tone: "error" }),
              );
          }}
        >
          <Input label="Policy name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Workflow" value={workflow} onChange={(e) => setWorkflow(e.target.value)} required />
          <Select label="Mode" value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="sequential">Sequential</option>
            <option value="parallel">Parallel</option>
          </Select>
          <Button type="submit">Create policy</Button>
        </form>
      ) : null}
      <DataTable columns={columns} rows={rows} rowKey={(r) => String(r.id ?? r.workflow)} loading={loading} />
    </div>
  );
}

export function ApprovalQueuePage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<{ id: number; decision: "approved" | "rejected" } | null>(
    null,
  );
  const [stepUp, setStepUp] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listApprovalQueue({ status: "pending", page: String(page) });
      const p = unwrapPaginator<Record<string, unknown>>(res);
      setRows(p.rows);
      setMeta(p.meta);
    } catch (err) {
      pushToast({ title: "Queue failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const columns: Column<Record<string, unknown>>[] = [
    { id: "id", header: "ID", cell: (r) => `#${String(r.id)}` },
    { id: "workflow", header: "Workflow", cell: (r) => <span className="font-mono text-xs">{String(r.workflow ?? "—")}</span> },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={String(r.status ?? "—")} /> },
    {
      id: "created",
      header: "Requested",
      cell: (r) => (r.created_at ? new Date(String(r.created_at)).toLocaleString() : "—"),
    },
    {
      id: "actions",
      header: "Decision",
      cell: (r) => (
        <div className="flex gap-2">
          <Button
            className="!px-2 !py-1 text-xs"
            onClick={() => setPending({ id: Number(r.id), decision: "approved" })}
          >
            Approve
          </Button>
          <Button
            variant="danger"
            className="!px-2 !py-1 text-xs"
            onClick={() => setPending({ id: Number(r.id), decision: "rejected" })}
          >
            Reject
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Staff", to: "/admin/users" }, { label: "Approval queue" }]}
        title="Governance approval queue"
        description="Maker-checker queue. Self-approval and unconfirmed step-up auth are enforced server-side."
      />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={stepUp} onChange={(e) => setStepUp(e.target.checked)} />
        Confirm step-up verification for sensitive approvals
      </label>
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
        emptyTitle="No pending approvals"
        emptyDescription="Sensitive approval requests appear here for secondary sign-off."
      />
      <ConfirmDialog
        open={pending != null}
        title={`${pending?.decision === "approved" ? "Approve" : "Reject"} request #${pending?.id}?`}
        message="This decision is logged immutably to the audit trail."
        confirmLabel="Confirm"
        danger={pending?.decision === "rejected"}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (!pending) return;
          const { id, decision } = pending;
          setPending(null);
          void decideApproval(id, { decision, step_up_confirmed: stepUp })
            .then(() => {
              pushToast({ title: `Approval ${decision}`, tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Decision failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
