import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { KpiCard } from "@/components/ui/KpiCard";
import { BreakdownBarList } from "@/components/ui/MiniCharts";
import { Spinner } from "@/components/ui/Spinner";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { formatCount } from "@/lib/money";
import { unwrapPaginator } from "@/lib/paginator";
import {
  fetchAiConfig,
  fetchAiUsageSummary,
  listAiApprovals,
  listAiEvaluations,
  listAiIncidents,
  type AiConfigStatus,
  type AiUsageSummary,
} from "@/services/ai-ops";

export function AiDashboardPage() {
  const { pushToast } = useUi();
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<AiConfigStatus | null>(null);
  const [summary, setSummary] = useState<AiUsageSummary | null>(null);
  const [pendingApprovals, setPendingApprovals] = useState(0);
  const [evals, setEvals] = useState(0);
  const [openIncidents, setOpenIncidents] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [c, sum, a, e, inc] = await Promise.all([
          fetchAiConfig(),
          fetchAiUsageSummary(),
          listAiApprovals({ status: "pending" }),
          listAiEvaluations(),
          listAiIncidents({ status: "open" }),
        ]);
        if (cancelled) return;
        setConfig(c.data);
        setSummary(sum.data);
        setPendingApprovals(unwrapPaginator(a).meta.total);
        setEvals(unwrapPaginator(e).meta.total);
        setOpenIncidents(unwrapPaginator(inc).meta.total);
      } catch (err) {
        if (!cancelled) {
          pushToast({ title: "AI dashboard failed", description: errorMessage(err), tone: "error" });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pushToast]);

  if (loading) {
    return (
      <div className="surface-panel p-6">
        <Spinner label="Loading AI operations…" />
      </div>
    );
  }

  const openaiReady = Boolean(config?.openai.enabled && config?.openai.api_key_configured);
  const meiliReady = Boolean(config?.meilisearch.enabled && config?.meilisearch.key_configured);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "AI" }]}
        title="AI operations center"
        description="Centralized provider health, feature toggles, token usage, approvals, and safety incidents — never invented metrics or billing claims."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard label="Recorded AI calls" value={formatCount(summary?.total_requests ?? 0)} />
        <KpiCard label="Failed calls" value={formatCount(summary?.failed_requests ?? 0)} />
        <KpiCard
          label="Tokens (in / out)"
          value={`${formatCount(summary?.prompt_tokens_total ?? 0)} / ${formatCount(summary?.completion_tokens_total ?? 0)}`}
          hint={summary?.estimated_cost_minor == null ? "Estimated cost: Not available" : `Estimated cost: ${formatCount(summary.estimated_cost_minor)} minor units`}
        />
        <KpiCard label="Pending approvals" value={formatCount(pendingApprovals)} />
        <KpiCard
          label="Open incidents / Evals"
          value={`${formatCount(openIncidents)} / ${formatCount(evals)}`}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="surface-panel space-y-2 p-4 text-sm">
          <h2 className="font-semibold">Provider availability</h2>
          <div className="flex flex-wrap items-center gap-2">
            <span>Default provider:</span>
            <StatusBadge status={config?.default_provider} />
            <span className="text-xs text-muted">{config?.mode_label}</span>
          </div>
          <p>Model: <span className="font-mono text-xs">{config?.openai.model ?? "Not available"}</span></p>
          <p>
            Live-call authorization:{" "}
            <StatusBadge status={config?.live_calls_authorized ? "authorized" : "off"} />
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <span>LLM (OpenAI-compatible):</span>
            <Badge tone={openaiReady && config?.live_calls_authorized ? "success" : "warn"}>
              {openaiReady && config?.live_calls_authorized
                ? "Live calls authorized"
                : openaiReady
                  ? "Key set, live calls off"
                  : "Unavailable (no API key)"}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span>Semantic Search (Meilisearch):</span>
            <Badge tone={meiliReady ? "success" : "warn"}>
              {meiliReady ? "Configured" : "Unavailable (no index key)"}
            </Badge>
          </div>
          <p className="text-xs text-muted">
            API keys live in server `.env` only and are never exposed in responses.
          </p>
        </section>

        <BreakdownBarList
          title="Requests by AI endpoint"
          items={(summary?.by_endpoint ?? []).map((f) => ({
            label: f.endpoint,
            value: f.total,
            formattedValue: `${formatCount(f.total)} calls`,
            subLabel: `${formatCount(f.failed)} failed · ${f.avg_latency_ms} ms avg`,
          }))}
          emptyMessage="No AI usage logged yet."
        />
      </div>

      <section className="surface-panel grid gap-2 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <p>Sessions: {formatCount(summary?.session_count ?? 0)}</p>
        <p>Messages: {formatCount(summary?.message_count ?? 0)}</p>
        <p>Successful requests: {formatCount(summary?.successful_requests ?? 0)}</p>
        <p>Provider requests: {formatCount(summary?.provider_request_count ?? 0)}</p>
        <p>Catalog latency: {summary?.catalog_latency_ms == null ? "Not available" : `${formatCount(summary.catalog_latency_ms)} ms`}</p>
        <p>Provider latency: {summary?.provider_latency_ms == null ? "Not available" : `${formatCount(summary.provider_latency_ms)} ms`}</p>
        <p>Estimated cost: {summary?.estimated_cost_minor == null ? "Not available" : `${formatCount(summary.estimated_cost_minor)} minor units`}</p>
        <p>Rate-limit events: {summary?.rate_limit_events == null ? "Not available" : formatCount(summary.rate_limit_events)}</p>
      </section>

      <div className="surface-panel grid gap-2 p-4 text-sm md:grid-cols-3">
        <Link className="text-[var(--color-ai-violet)] hover:underline" to="/ai/providers">
          Providers & feature toggles →
        </Link>
        <Link className="text-[var(--color-ai-violet)] hover:underline" to="/ai/approvals">
          AI approval & catalog draft queue →
        </Link>
        <Link className="text-[var(--color-ai-violet)] hover:underline" to="/ai/evaluations">
          Quality evaluation →
        </Link>
        <Link className="text-[var(--color-ai-violet)] hover:underline" to="/ai/sessions">
          Conversation transcripts →
        </Link>
        <Link className="text-[var(--color-ai-violet)] hover:underline" to="/ai/search">
          Semantic search & intents →
        </Link>
        <Link className="text-[var(--color-ai-violet)] hover:underline" to="/ai/incidents">
          Safety & error incidents →
        </Link>
      </div>
    </div>
  );
}
