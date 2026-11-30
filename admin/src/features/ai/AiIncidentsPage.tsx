import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  fetchAiUsage,
  listAiIncidents,
  resolveAiIncident,
  type AiIncidentRow,
  type AiUsageLog,
} from "@/services/ai-ops";

export function AiIncidentsPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("ai.manage");
  const [incidents, setIncidents] = useState<AiIncidentRow[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [failedLogs, setFailedLogs] = useState<AiUsageLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolving, setResolving] = useState<AiIncidentRow | null>(null);
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page) };
      if (statusFilter) params.status = statusFilter;
      const [incRes, logRes] = await Promise.all([
        listAiIncidents(params),
        fetchAiUsage({ status: "failed", per_page: "25" }),
      ]);
      const p = unwrapPaginator<AiIncidentRow>(incRes);
      setIncidents(p.rows);
      setMeta(p.meta);
      setFailedLogs(unwrapPaginator<AiUsageLog>(logRes).rows);
    } catch (err) {
      pushToast({ title: "Incidents load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast, statusFilter]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const incidentCols: Column<AiIncidentRow>[] = [
    { id: "ref", header: "Ref", cell: (r) => <span className="font-mono text-xs">{r.incident_ref}</span> },
    { id: "sev", header: "Severity", cell: (r) => <Badge tone={r.severity === "high" ? "danger" : "warn"}>{r.severity}</Badge> },
    { id: "cat", header: "Category", cell: (r) => r.category },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { id: "sum", header: "Summary", cell: (r) => r.summary },
    {
      id: "actions",
      header: "Action",
      cell: (r) =>
        canManage && (r.status === "open" || r.status === "acknowledged") ? (
          <div className="flex gap-1.5">
            {r.status === "open" ? (
              <Button
                variant="secondary"
                className="!px-2 !py-1 text-xs"
                onClick={() =>
                  void resolveAiIncident(r.id, { status: "acknowledged" })
                    .then(() => {
                      pushToast({ title: "Incident acknowledged", tone: "success" });
                      return load();
                    })
                    .catch((err) =>
                      pushToast({ title: "Acknowledge failed", description: errorMessage(err), tone: "error" }),
                    )
                }
              >
                Acknowledge
              </Button>
            ) : null}
            <Button
              className="!px-2 !py-1 text-xs"
              onClick={() => {
                setResolving(r);
                setNote(r.resolution_note ?? "");
              }}
            >
              Resolve
            </Button>
          </div>
        ) : (
          <span className="text-xs text-muted">{r.resolution_note ?? "—"}</span>
        ),
    },
  ];

  const logCols: Column<AiUsageLog>[] = [
    { id: "id", header: "Log", cell: (r) => `#${r.id}` },
    { id: "endpoint", header: "Endpoint", cell: (r) => r.endpoint ?? "—" },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { id: "err", header: "Error code", cell: (r) => r.error_code ?? "—" },
    {
      id: "when",
      header: "Occurred",
      cell: (r) => (r.occurred_at ? new Date(r.occurred_at).toLocaleString() : "—"),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "AI", to: "/ai" }, { label: "Incidents" }]}
        title="AI incident & failure log"
        description="Track provider errors, safety flags, and escalations. Human handoffs route through CRM Support Inbox."
        actions={
          <Select
            label="Status"
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
          >
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
          </Select>
        }
      />

      <p className="text-sm">
        Customer escalations:{" "}
        <Link className="text-[var(--color-ai-violet)] hover:underline" to="/customers/inbox">
          Open omnichannel inbox →
        </Link>
      </p>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">AI safety & operational incidents</h3>
        <DataTable
          columns={incidentCols}
          rows={incidents}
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
          emptyTitle="No open AI incidents"
          emptyDescription="Recorded safety and runtime incidents appear here."
        />
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Failed AI usage logs</h3>
        <DataTable
          columns={logCols}
          rows={failedLogs}
          rowKey={(r) => r.id}
          loading={loading}
          emptyTitle="No failed AI requests"
          emptyDescription="Provider errors and timeouts are captured here automatically."
        />
      </section>

      <Modal
        open={resolving != null}
        onClose={() => setResolving(null)}
        title={resolving ? `Resolve ${resolving.incident_ref}` : "Resolve incident"}
      >
        <div className="space-y-3">
          <p className="text-xs text-muted">{resolving?.summary}</p>
          <textarea
            aria-label="Incident resolution note"
            className="min-h-[96px] w-full rounded-[var(--radius-md)] border border-[var(--color-border)] p-3 text-sm"
            placeholder="Resolution or remediation note…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setResolving(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!resolving) return;
                const id = resolving.id;
                setResolving(null);
                void resolveAiIncident(id, { status: "resolved", resolution_note: note })
                  .then(() => {
                    pushToast({ title: "Incident resolved", tone: "success" });
                    return load();
                  })
                  .catch((err) =>
                    pushToast({ title: "Resolve failed", description: errorMessage(err), tone: "error" }),
                  );
              }}
            >
              Mark resolved
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
