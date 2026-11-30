import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { KpiCard } from "@/components/ui/KpiCard";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { formatCount } from "@/lib/money";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  fetchAiUsage,
  fetchAiUsageSummary,
  type AiUsageLog,
  type AiUsageSummary,
} from "@/services/ai-ops";

export function AiUsagePage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<AiUsageLog[]>([]);
  const [summary, setSummary] = useState<AiUsageSummary | null>(null);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [endpointFilter, setEndpointFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), per_page: "25", paginated: "1" };
      if (statusFilter) params.status = statusFilter;
      if (endpointFilter) params.endpoint = endpointFilter;
      const [res, sum] = await Promise.all([fetchAiUsage(params), fetchAiUsageSummary()]);
      const p = unwrapPaginator<AiUsageLog>(res);
      setRows(p.rows);
      setMeta(p.meta);
      setSummary(sum.data);
    } catch (err) {
      pushToast({ title: "Usage load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [endpointFilter, page, pushToast, statusFilter]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const columns: Column<AiUsageLog>[] = [
    { id: "id", header: "ID", cell: (r) => `#${r.id}` },
    { id: "endpoint", header: "Endpoint", cell: (r) => r.endpoint ?? "—" },
    { id: "provider", header: "Provider", cell: (r) => r.provider ?? "—" },
    { id: "model", header: "Model", cell: (r) => r.model ?? "—" },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { id: "latency", header: "Latency", cell: (r) => (r.latency_ms != null ? `${r.latency_ms} ms` : "—") },
    {
      id: "tokens",
      header: "Tokens (in / out)",
      cell: (r) => `${formatCount(r.prompt_tokens ?? 0)} / ${formatCount(r.completion_tokens ?? 0)}`,
    },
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
        crumbs={[{ label: "AI", to: "/ai" }, { label: "Usage" }]}
        title="AI usage & token telemetry"
        description="Actual prompt/completion tokens and latency from recorded usage logs. Billing cost estimates are never invented."
        actions={
          <div className="flex flex-wrap gap-2">
            <Select
              label="Endpoint"
              value={endpointFilter}
              onChange={(e) => {
                setPage(1);
                setEndpointFilter(e.target.value);
              }}
            >
              <option value="">All endpoints</option>
              <option value="chat">Assistant chat</option>
              <option value="search">Semantic search</option>
              <option value="suggest">Product suggest</option>
              <option value="compare">Compare</option>
              <option value="advise">Advise</option>
            </Select>
            <Select
              label="Status"
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
            >
              <option value="">All statuses</option>
              <option value="ok">OK</option>
              <option value="sandbox">Sandbox</option>
              <option value="failed">Failed</option>
              <option value="error">Error</option>
            </Select>
          </div>
        }
      />

      {summary ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <KpiCard label="Total requests" value={formatCount(summary.total_requests)} />
          <KpiCard label="Failed requests" value={formatCount(summary.failed_requests)} />
          <KpiCard label="Avg latency" value={`${summary.avg_latency_ms ?? 0} ms`} />
          <KpiCard label="Prompt tokens" value={formatCount(summary.prompt_tokens_total)} />
          <KpiCard label="Completion tokens" value={formatCount(summary.completion_tokens_total)} />
        </div>
      ) : null}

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
        emptyTitle="No AI usage logs recorded"
        emptyDescription="Usage rows appear when AI features execute."
      />
    </div>
  );
}
