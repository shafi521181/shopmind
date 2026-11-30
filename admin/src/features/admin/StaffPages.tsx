import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  activateStaff,
  createDepartment,
  createTeam,
  fetchRbacRoles,
  getStaff,
  inviteStaff,
  listDepartments,
  listInvitations,
  listStaff,
  listTeams,
  revokeInvitation,
  revokeUserSessions,
  suspendStaff,
  updateStaff,
  type StaffUser,
} from "@/services/governance";

export function StaffDirectoryPage() {
  const { hasPermission } = useAuth();
  const canSuspend = hasPermission("users.suspend");
  const { pushToast } = useUi();
  const [rows, setRows] = useState<StaffUser[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [suspendId, setSuspendId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page) };
      if (q) params.q = q;
      if (status) params.status = status;
      if (roleFilter) params.staff_role = roleFilter;
      const res = await listStaff(params);
      const p = unwrapPaginator<StaffUser>(res);
      setRows(p.rows);
      setMeta(p.meta);
    } catch (err) {
      pushToast({ title: "Staff load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast, q, roleFilter, status]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const columns: Column<StaffUser>[] = [
    {
      id: "name",
      header: "Staff member",
      cell: (r) => (
        <div>
          <Link className="font-semibold text-[var(--color-ai-violet)] hover:underline" to={`/admin/users/${r.id}`}>
            {r.name}
          </Link>
          <div className="text-xs text-muted">{r.email}</div>
        </div>
      ),
    },
    { id: "role", header: "Built-in role", cell: (r) => <Badge tone="neutral">{r.staff_role ?? "—"}</Badge> },
    {
      id: "customRoles",
      header: "RBAC roles",
      cell: (r) => (r.roles?.length ? r.roles.map((x) => x.name).join(", ") : "—"),
    },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    {
      id: "teams",
      header: "Teams",
      cell: (r) => (r.teams?.length ? r.teams.map((t) => t.name).join(", ") : "—"),
    },
    {
      id: "login",
      header: "Last login",
      cell: (r) => (r.last_login_at ? new Date(r.last_login_at).toLocaleString() : "Never"),
    },
    {
      id: "actions",
      header: "Account",
      cell: (r) =>
        canSuspend ? (
          r.status === "suspended" ? (
            <Button
              variant="secondary"
              className="!px-2 !py-1 text-xs"
              onClick={() => {
                void activateStaff(r.id)
                  .then(() => {
                    pushToast({ title: "Staff activated", tone: "success" });
                    return load();
                  })
                  .catch((err) =>
                    pushToast({ title: "Activate failed", description: errorMessage(err), tone: "error" }),
                  );
              }}
            >
              Activate
            </Button>
          ) : (
            <Button variant="danger" className="!px-2 !py-1 text-xs" onClick={() => setSuspendId(r.id)}>
              Suspend
            </Button>
          )
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Administration" }, { label: "Staff" }]}
        title="Staff directory"
        description="Staff accounts separated strictly from customers. Last-administrator suspension is blocked."
        actions={
          <div className="flex flex-wrap items-end gap-2">
            <SearchInput
              value={q}
              onChange={(e) => {
                setPage(1);
                setQ(e.target.value);
              }}
              placeholder="Search name or email…"
            />
            <Select
              label="Role"
              value={roleFilter}
              onChange={(e) => {
                setPage(1);
                setRoleFilter(e.target.value);
              }}
            >
              <option value="">All roles</option>
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
              <option value="support">Support</option>
            </Select>
            <Select
              label="Status"
              value={status}
              onChange={(e) => {
                setPage(1);
                setStatus(e.target.value);
              }}
            >
              <option value="">All</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </Select>
          </div>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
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

      <ConfirmDialog
        open={suspendId != null}
        title={`Suspend staff #${suspendId}?`}
        message="Revokes all active Sanctum sessions and blocks login. The last active admin cannot be suspended."
        confirmLabel="Suspend"
        danger
        onCancel={() => setSuspendId(null)}
        onConfirm={() => {
          if (suspendId == null) return;
          const id = suspendId;
          setSuspendId(null);
          void suspendStaff(id, "Offboarded via admin")
            .then(() => {
              pushToast({ title: "Staff suspended", tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Suspend failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}

export function StaffProfilePage({ userId }: { userId: string }) {
  const { user: actor, hasPermission } = useAuth();
  const canEdit = hasPermission("users.suspend");
  const canRevoke = hasPermission("security.manage");
  const { pushToast } = useUi();

  const [data, setData] = useState<StaffUser | null>(null);
  const [allRoles, setAllRoles] = useState<Array<{ id: number; name: string; slug: string }>>([]);
  const [allTeams, setAllTeams] = useState<Array<{ id: number; name: string }>>([]);
  const [name, setName] = useState("");
  const [staffRole, setStaffRole] = useState("support");
  const [roleIds, setRoleIds] = useState<Set<number>>(new Set());
  const [teamIds, setTeamIds] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [staffRes, rolesRes, teamsRes] = await Promise.all([
        getStaff(userId),
        fetchRbacRoles(),
        listTeams(),
      ]);
      const u = staffRes.data;
      setData(u);
      setName(u.name);
      setStaffRole(u.staff_role ?? "support");
      setRoleIds(new Set((u.roles ?? []).map((r) => r.id)));
      setTeamIds(new Set((u.teams ?? []).map((t) => t.id)));
      setAllRoles(unwrapList(rolesRes.data));
      setAllTeams(unwrapList(teamsRes.data));
    } catch (err) {
      pushToast({ title: "Profile failed", description: errorMessage(err), tone: "error" });
    }
  }, [pushToast, userId]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  if (!data) {
    return (
      <div className="surface-panel p-6">
        <Spinner label="Loading staff profile…" />
      </div>
    );
  }

  const isSelf = actor?.id === data.id;

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Staff", to: "/admin/users" }, { label: data.name }]}
        title={data.name}
        description={`${data.email} · Last login: ${data.last_login_at ? new Date(data.last_login_at).toLocaleString() : "Never"}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={data.status} />
            {canRevoke ? (
              <Button
                variant="danger"
                onClick={() =>
                  void revokeUserSessions(data.id)
                    .then(() => pushToast({ title: "Sessions revoked", tone: "success" }))
                    .catch((err) =>
                      pushToast({ title: "Revoke failed", description: errorMessage(err), tone: "error" }),
                    )
                }
              >
                Revoke active sessions
              </Button>
            ) : null}
          </div>
        }
      />

      <form
        className="surface-panel space-y-4 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          setSaving(true);
          void updateStaff(data.id, {
            name,
            ...(isSelf ? {} : { staff_role: staffRole }),
            role_ids: Array.from(roleIds),
            team_ids: Array.from(teamIds),
          })
            .then((res) => {
              setData(res.data);
              pushToast({ title: "Staff profile updated", tone: "success" });
            })
            .catch((err) =>
              pushToast({ title: "Update failed", description: errorMessage(err), tone: "error" }),
            )
            .finally(() => setSaving(false));
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Profile, role & team assignment</h2>
          {canEdit ? (
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save profile"}
            </Button>
          ) : (
            <Badge tone="neutral">Read-only (requires users.suspend)</Badge>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <Input
            label="Full name"
            disabled={!canEdit}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Select
            label="Built-in staff role"
            disabled={!canEdit || isSelf}
            value={staffRole}
            onChange={(e) => setStaffRole(e.target.value)}
          >
            <option value="support">Support</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </Select>
        </div>

        {isSelf ? (
          <p className="text-xs text-muted">Self-role modification is blocked to prevent lockouts or privilege escalation.</p>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
              Assigned RBAC roles
            </p>
            <div className="space-y-1.5">
              {allRoles.map((r) => (
                <label key={r.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={roleIds.has(r.id)}
                    onChange={(e) => {
                      const next = new Set(roleIds);
                      if (e.target.checked) next.add(r.id);
                      else next.delete(r.id);
                      setRoleIds(next);
                    }}
                  />
                  <span>{r.name}</span>
                  <span className="font-mono text-xs text-muted">({r.slug})</span>
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
              Team memberships
            </p>
            <div className="space-y-1.5">
              {allTeams.length === 0 ? (
                <p className="text-xs text-muted">No teams created yet.</p>
              ) : (
                allTeams.map((t) => (
                  <label key={t.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={teamIds.has(t.id)}
                      onChange={(e) => {
                        const next = new Set(teamIds);
                        if (e.target.checked) next.add(t.id);
                        else next.delete(t.id);
                        setTeamIds(next);
                      }}
                    />
                    <span>{t.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>
        </div>
      </form>

      <section className="surface-panel space-y-2 p-4">
        <h2 className="text-sm font-semibold">
          Effective permissions ({data.permissions?.length ?? 0})
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {(data.permissions ?? []).map((p) => (
            <Badge key={p} tone="neutral">
              <span className="font-mono">{p}</span>
            </Badge>
          ))}
        </div>
      </section>

      {data.recent_activity ? (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold">Recent audited activity</h2>
          <DataTable
            columns={[
              { id: "action", header: "Action", cell: (r) => <span className="font-mono text-xs">{r.action}</span> },
              { id: "sub", header: "Subject", cell: (r) => `${r.subject_type ?? ""}#${r.subject_id ?? ""}` },
              { id: "ip", header: "IP", cell: (r) => r.ip ?? "—" },
              {
                id: "when",
                header: "Occurred",
                cell: (r) => (r.occurred_at ? new Date(r.occurred_at).toLocaleString() : "—"),
              },
            ]}
            rows={data.recent_activity}
            rowKey={(r) => r.id}
            emptyTitle="No recorded actions"
            emptyDescription="Audited staff mutations appear here."
          />
        </section>
      ) : null}
    </div>
  );
}

export function StaffInvitationsPage() {
  const { hasPermission } = useAuth();
  const canInvite = hasPermission("users.suspend");
  const { pushToast } = useUi();
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("support");
  const [tokenOnce, setTokenOnce] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listInvitations({ page: String(page) });
      const p = unwrapPaginator<Record<string, unknown>>(res);
      setRows(p.rows);
      setMeta(p.meta);
    } catch (err) {
      pushToast({ title: "Invitations failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const columns: Column<Record<string, unknown>>[] = [
    { id: "email", header: "Email", cell: (r) => String(r.email ?? "—") },
    { id: "name", header: "Name", cell: (r) => String(r.name ?? "—") },
    { id: "role", header: "Role", cell: (r) => String(r.staff_role ?? "—") },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={String(r.status ?? "—")} /> },
    {
      id: "expires",
      header: "Expires",
      cell: (r) => (r.expires_at ? new Date(String(r.expires_at)).toLocaleDateString() : "—"),
    },
    {
      id: "actions",
      header: "",
      cell: (r) =>
        canInvite && r.status === "pending" ? (
          <Button
            variant="ghost"
            className="!px-2 !py-1 text-xs"
            onClick={() => {
              void revokeInvitation(Number(r.id))
                .then(() => {
                  pushToast({ title: "Invitation revoked", tone: "success" });
                  return load();
                })
                .catch((err) =>
                  pushToast({ title: "Revoke failed", description: errorMessage(err), tone: "error" }),
                );
            }}
          >
            Revoke
          </Button>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Staff", to: "/admin/users" }, { label: "Invitations" }]}
        title="Staff invitations"
        description="Single-use onboarding tokens shown once at creation and hashed at rest."
      />
      {canInvite ? (
        <form
          className="surface-panel flex flex-wrap items-end gap-2 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void inviteStaff({ email, name, staff_role: role })
              .then((res) => {
                setTokenOnce(String(res.data.invite_token));
                pushToast({ title: "Invitation created", tone: "success" });
                setEmail("");
                setName("");
                return load();
              })
              .catch((err) =>
                pushToast({ title: "Invite failed", description: errorMessage(err), tone: "error" }),
              );
          }}
        >
          <Input label="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <Select label="Role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="support">Support</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </Select>
          <Button type="submit">Send invite</Button>
        </form>
      ) : null}
      {tokenOnce ? (
        <div className="surface-panel p-3 text-sm">
          <p className="font-medium">Invite token (copy now — shown once)</p>
          <code className="break-all text-xs">{tokenOnce}</code>
        </div>
      ) : null}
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

export function TeamsDepartmentsPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission("settings.manage");
  const { pushToast } = useUi();
  const [teams, setTeams] = useState<
    Array<{ id: number; name: string; slug?: string; department?: { name?: string } | null; users?: Array<{ id: number }> }>
  >([]);
  const [depts, setDepts] = useState<Array<{ id: number; name: string; slug?: string }>>([]);
  const [teamName, setTeamName] = useState("");
  const [teamDeptId, setTeamDeptId] = useState("");
  const [deptName, setDeptName] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [t, d] = await Promise.all([listTeams(), listDepartments()]);
      setTeams(unwrapList(t.data));
      setDepts(unwrapList(d.data));
    } catch (err) {
      pushToast({ title: "Teams load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Staff", to: "/admin/users" }, { label: "Teams" }]}
        title="Teams & departments"
        description="Organizational scoping for staff groups."
      />
      {canManage ? (
        <div className="grid gap-3 md:grid-cols-2">
          <form
            className="surface-panel flex flex-wrap items-end gap-2 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              void createDepartment({ name: deptName })
                .then(() => {
                  pushToast({ title: "Department created", tone: "success" });
                  setDeptName("");
                  return load();
                })
                .catch((err) =>
                  pushToast({ title: "Department failed", description: errorMessage(err), tone: "error" }),
                );
            }}
          >
            <Input label="Department name" value={deptName} onChange={(e) => setDeptName(e.target.value)} required />
            <Button type="submit">Add department</Button>
          </form>
          <form
            className="surface-panel flex flex-wrap items-end gap-2 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              void createTeam({
                name: teamName,
                ...(teamDeptId ? { department_id: Number(teamDeptId) } : {}),
              })
                .then(() => {
                  pushToast({ title: "Team created", tone: "success" });
                  setTeamName("");
                  return load();
                })
                .catch((err) =>
                  pushToast({ title: "Team failed", description: errorMessage(err), tone: "error" }),
                );
            }}
          >
            <Input label="Team name" value={teamName} onChange={(e) => setTeamName(e.target.value)} required />
            <Select label="Department" value={teamDeptId} onChange={(e) => setTeamDeptId(e.target.value)}>
              <option value="">None</option>
              {depts.map((d) => (
                <option key={d.id} value={String(d.id)}>
                  {d.name}
                </option>
              ))}
            </Select>
            <Button type="submit">Add team</Button>
          </form>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <section className="space-y-2">
          <h2 className="text-sm font-semibold">Departments</h2>
          <DataTable
            columns={[
              { id: "name", header: "Name", cell: (r) => r.name },
              { id: "slug", header: "Slug", cell: (r) => <span className="font-mono text-xs">{r.slug ?? "—"}</span> },
            ]}
            rows={depts}
            rowKey={(r) => r.id}
            loading={loading}
          />
        </section>
        <section className="space-y-2">
          <h2 className="text-sm font-semibold">Teams</h2>
          <DataTable
            columns={[
              { id: "name", header: "Team", cell: (r) => r.name },
              { id: "dept", header: "Department", cell: (r) => r.department?.name ?? "—" },
              { id: "members", header: "Members", cell: (r) => String(r.users?.length ?? 0) },
            ]}
            rows={teams}
            rowKey={(r) => r.id}
            loading={loading}
          />
        </section>
      </div>
    </div>
  );
}
