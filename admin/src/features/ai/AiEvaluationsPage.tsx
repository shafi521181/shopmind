import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { KpiCard } from "@/components/ui/KpiCard";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { formatCount } from "@/lib/money";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  listAiEvaluations,
  runAiEvaluation,
  type AiEvaluationRun,
} from "@/services/ai-ops";

export function AiEvaluationsPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("ai.manage");
  const [rows, setRows] = useState<AiEvaluationRun[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const [lastResult, setLastResult] = useState<AiEvaluationRun | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listAiEvaluations({ page: String(page) });
      const p = unwrapPaginator<AiEvaluationRun>(res);
      setRows(p.rows);
      setMeta(p.meta);
    } catch (err) {
      pushToast({ title: "Evaluations load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const columns: Column<AiEvaluationRun>[] = [
    { id: "ref", header: "Run", cell: (r) => r.run_ref ?? `#${r.id}` },
    { id: "dataset", header: "Dataset", cell: (r) => r.dataset_key ?? "—" },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { id: "total", header: "Total cases", cell: (r) => formatCount(r.total_cases ?? 0) },
    { id: "passed", header: "Passed cases", cell: (r) => formatCount(r.passed_cases ?? 0) },
    {
      id: "grounding",
      header: "Grounding rate",
      cell: (r) => (r.grounding_pass_rate != null ? `${r.grounding_pass_rate}%` : "—"),
    },
    {
      id: "retrieval",
      header: "Retrieval hit",
      cell: (r) => (r.retrieval_hit_rate != null ? `${r.retrieval_hit_rate}%` : "—"),
    },
    {
      id: "created",
      header: "Executed",
      cell: (r) => (r.created_at ? new Date(r.created_at).toLocaleString() : "—"),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "AI", to: "/ai" }, { label: "Evaluations" }]}
        title="AI response quality evaluation"
        description="Runs grounded retrieval & prompt-injection self-tests without fabricating quality metrics."
        actions={
          canManage ? (
            <Button onClick={() => setConfirm(true)}>Run evaluation</Button>
          ) : (
            <span className="text-sm text-muted">Requires ai.manage</span>
          )
        }
      />

      {lastResult ? (
        <div className="grid gap-3 sm:grid-cols-4">
          <KpiCard label="Latest run" value={lastResult.run_ref ?? `#${lastResult.id}`} />
          <KpiCard
            label="Passed / Total"
            value={`${lastResult.passed_cases ?? 0} / ${lastResult.total_cases ?? 0}`}
          />
          <KpiCard
            label="Grounding pass rate"
            value={lastResult.grounding_pass_rate != null ? `${lastResult.grounding_pass_rate}%` : "—"}
          />
          <KpiCard
            label="Retrieval hit rate"
            value={lastResult.retrieval_hit_rate != null ? `${lastResult.retrieval_hit_rate}%` : "—"}
          />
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
      />

      <ConfirmDialog
        open={confirm}
        title="Run AI evaluation?"
        message="Executes grounding and safety self-tests against the active evaluation harness."
        confirmLabel="Run evaluation"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          void runAiEvaluation()
            .then((res) => {
              setLastResult(res.data);
              pushToast({ title: "Evaluation complete", tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Evaluation failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
