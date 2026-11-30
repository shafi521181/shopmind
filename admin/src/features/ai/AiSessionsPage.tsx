import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Drawer } from "@/components/ui/Drawer";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import { getAiSession, listAiSessions, type AiSession } from "@/services/ai-ops";

export function AiSessionsPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<AiSession[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState<AiSession | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page) };
      if (status) params.status = status;
      const res = await listAiSessions(params);
      const p = unwrapPaginator<AiSession>(res);
      setRows(p.rows);
      setMeta(p.meta);
    } catch (err) {
      pushToast({ title: "Sessions load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast, status]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const columns: Column<AiSession>[] = [
    {
      id: "id",
      header: "Session",
      cell: (r) => (
        <Button
          variant="ghost"
          className="!px-2 !py-1 text-xs"
          onClick={() =>
            void getAiSession(r.id)
              .then((res) => setSelected(res.data))
              .catch((err) =>
                pushToast({ title: "Session detail failed", description: errorMessage(err), tone: "error" }),
              )
          }
        >
          #{r.id} · Inspect
        </Button>
      ),
    },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { id: "locale", header: "Locale", cell: (r) => r.locale ?? "—" },
    {
      id: "token",
      header: "Token (masked)",
      cell: (r) =>
        r.session_token
          ? `${r.session_token.slice(0, 4)}…${r.session_token.slice(-4)}`
          : "—",
    },
    {
      id: "created",
      header: "Started",
      cell: (r) => (r.created_at ? new Date(r.created_at).toLocaleString() : "—"),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "AI", to: "/ai" }, { label: "Conversations" }]}
        title="AI conversation review"
        description="Inspect assistant session transcripts and escalations. Session tokens remain masked."
        actions={
          <Select
            label="Status"
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="escalated">Escalated</option>
            <option value="closed">Closed</option>
          </Select>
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

      <Drawer
        open={selected != null}
        onClose={() => setSelected(null)}
        title={selected ? `AI Session #${selected.id}` : "Session"}
      >
        {selected ? (
          <div className="space-y-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selected.status} />
              <span className="text-xs text-muted">Locale: {selected.locale ?? "en"}</span>
            </div>
            {(selected.messages ?? []).length === 0 ? (
              <p className="text-xs text-muted">No messages recorded in this session.</p>
            ) : (
              (selected.messages ?? []).map((m) => (
                <div key={m.id} className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
                    {m.role}
                  </div>
                  <p className="whitespace-pre-wrap text-sm">{m.content}</p>
                </div>
              ))
            )}
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
