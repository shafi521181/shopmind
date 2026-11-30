import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { SearchInput } from "@/components/ui/SearchInput";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  fetchAiUsage,
  listAiSearchIntents,
  type AiSearchIntentRow,
  type AiUsageLog,
} from "@/services/ai-ops";

export function AiSearchAnalyticsPage() {
  const { pushToast } = useUi();
  const [intents, setIntents] = useState<AiSearchIntentRow[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [logs, setLogs] = useState<AiUsageLog[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page) };
      if (q) params.q = q;
      const [intentRes, usageRes] = await Promise.all([
        listAiSearchIntents(params),
        fetchAiUsage({ per_page: "50", paginated: "1", endpoint: "search" }),
      ]);
      const p = unwrapPaginator<AiSearchIntentRow>(intentRes);
      setIntents(p.rows);
      setMeta(p.meta);
      setLogs(unwrapPaginator<AiUsageLog>(usageRes).rows);
    } catch (err) {
      pushToast({ title: "Search analytics failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast, q]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const intentCols: Column<AiSearchIntentRow>[] = [
    { id: "raw", header: "Search query", cell: (r) => r.raw_query ?? "—" },
    { id: "loc", header: "Locale", cell: (r) => r.locale ?? "en" },
    {
      id: "ext",
      header: "Extracted intent",
      cell: (r) => (r.extracted ? JSON.stringify(r.extracted) : "—"),
    },
    {
      id: "filters",
      header: "Mapped filters",
      cell: (r) => (r.mapped_filters ? JSON.stringify(r.mapped_filters) : "—"),
    },
    { id: "src", header: "Engine", cell: (r) => <StatusBadge status={r.source ?? "rules"} /> },
    {
      id: "when",
      header: "Timestamp",
      cell: (r) => (r.created_at ? new Date(r.created_at).toLocaleString() : "—"),
    },
  ];

  const logCols: Column<AiUsageLog>[] = [
    { id: "id", header: "Log", cell: (r) => `#${r.id}` },
    { id: "provider", header: "Provider", cell: (r) => r.provider ?? "—" },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { id: "latency", header: "Latency", cell: (r) => (r.latency_ms != null ? `${r.latency_ms} ms` : "—") },
    {
      id: "when",
      header: "Occurred",
      cell: (r) => (r.occurred_at ? new Date(r.occurred_at).toLocaleString() : "—"),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "AI", to: "/ai" }, { label: "Search" }]}
        title="AI semantic search analytics"
        description="Captured customer search queries, normalized intents, result counts, and latency — no invented relevance scores."
        actions={
          <SearchInput
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Filter queries…"
          />
        }
      />

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Search intent logs</h3>
        <DataTable
          columns={intentCols}
          rows={intents}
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
          emptyTitle="No search intents recorded"
          emptyDescription="Semantic search logs populate when customers run AI searches."
        />
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Semantic search provider executions</h3>
        <DataTable columns={logCols} rows={logs} rowKey={(r) => r.id} loading={loading} />
      </section>
    </div>
  );
}
