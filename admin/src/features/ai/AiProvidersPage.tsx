import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import {
  fetchAiConfig,
  updateAiConfig,
  type AiConfigStatus,
  type AiFeatureFlags,
} from "@/services/ai-ops";

const FEATURE_LABELS: Array<{ key: keyof AiFeatureFlags; label: string; desc: string }> = [
  { key: "assistant_enabled", label: "Storefront Shopping Assistant", desc: "Conversational Q&A and product comparison sessions" },
  { key: "semantic_search_enabled", label: "Semantic & Hybrid Search", desc: "Meilisearch + intent normalization in /ai/search" },
  { key: "recommendations_enabled", label: "AI Recommendations", desc: "Grounded alternative and bundle suggestions" },
  { key: "catalog_ai_enabled", label: "Catalog Description & SEO Drafts", desc: "Staff-only draft generation in Product PIM" },
  { key: "review_summary_enabled", label: "Review Summaries", desc: "Read-only aggregation over verified customer reviews" },
];

export function AiProvidersPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("ai.manage");
  const [config, setConfig] = useState<AiConfigStatus | null>(null);
  const [features, setFeatures] = useState<AiFeatureFlags | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetchAiConfig()
      .then((res) => {
        setConfig(res.data);
        if (res.data.features) setFeatures(res.data.features);
      })
      .catch((err) =>
        pushToast({ title: "Config load failed", description: errorMessage(err), tone: "error" }),
      )
      .finally(() => setLoading(false));
  }, [pushToast]);

  if (loading) {
    return (
      <div className="surface-panel p-6">
        <Spinner label="Loading provider status…" />
      </div>
    );
  }

  const limitEntries = Object.entries(config?.limits ?? {});

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "AI", to: "/ai" }, { label: "Providers" }]}
        title="AI provider health & feature controls"
        description="Runtime feature toggles persist in platform settings. API keys remain server-env only and are never returned."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <section className="surface-panel space-y-2 p-4 text-sm">
          <h2 className="font-semibold">OpenAI-compatible LLM</h2>
          <p>
            Readiness:{" "}
            <Badge
              tone={
                config?.openai.readiness === "AUTHORIZED"
                  ? "success"
                  : config?.openai.readiness === "CONFIGURED"
                    ? "warn"
                    : "neutral"
              }
            >
              {config?.openai.readiness ?? "MOCKED"}
            </Badge>{" "}
            <Badge tone="warn">LIVE_VERIFIED never auto-claimed</Badge>
          </p>
          <p>
            Provider status:{" "}
            <Badge tone={config?.openai.enabled && config?.openai.api_key_configured && config?.live_calls_authorized ? "success" : "warn"}>
              {config?.openai.enabled && config?.openai.api_key_configured && config?.live_calls_authorized
                ? "Live calls authorized"
                : config?.openai.enabled && config?.openai.api_key_configured
                  ? "Key set, live calls off"
                  : "Unavailable (configure server env)"}
            </Badge>
          </p>
          <p>Model: <span className="font-mono text-xs">{config?.openai.model ?? "—"}</span></p>
          <p>Base URL: <span className="font-mono text-xs">{config?.openai.base_url ?? "—"}</span></p>
          <p>
            API key: <StatusBadge status={config?.openai.api_key_configured ? "configured" : "missing"} />
          </p>
          <p className="text-xs text-muted">
            {config?.mode_label ?? "Secret keys cannot be viewed or edited via browser APIs."}
          </p>
        </section>

        <section className="surface-panel space-y-2 p-4 text-sm">
          <h2 className="font-semibold">Meilisearch vector/hybrid index</h2>
          <p>
            Index status:{" "}
            <Badge tone={config?.meilisearch.enabled && config?.meilisearch.key_configured ? "success" : "warn"}>
              {config?.meilisearch.enabled && config?.meilisearch.key_configured
                ? "Ready"
                : "Unavailable (SQL fallback active)"}
            </Badge>
          </p>
          <p>Host: <span className="font-mono text-xs">{config?.meilisearch.host ?? "—"}</span></p>
          <p>Index: <span className="font-mono text-xs">{config?.meilisearch.index ?? "—"}</span></p>
          <p>
            Key: <StatusBadge status={config?.meilisearch.key_configured ? "configured" : "missing"} />
          </p>
        </section>
      </div>

      <section className="surface-panel space-y-2 p-4 text-sm">
        <h2 className="font-semibold">Server-controlled limits</h2>
        <p className="text-xs text-muted">
          These values come from the server environment. This screen cannot change them or turn live calls on.
        </p>
        <dl className="grid gap-2 sm:grid-cols-2">
          <div>Provider: <span className="font-mono text-xs">{config?.default_provider ?? "—"}</span> · environment</div>
          <div>Model: <span className="font-mono text-xs">{config?.openai.model ?? "—"}</span> · environment</div>
          <div>Output token limit: {config?.read_only?.output_token_limit ?? "Not available"} · environment</div>
          <div>Request timeout: {config?.read_only?.request_timeout_seconds ?? "Not available"}s · environment</div>
          <div>Session token budget: {config?.read_only?.session_token_budget ?? "Not available"} · environment</div>
          <div>Rate limit: {config?.read_only?.rate_limit_per_minute ?? "Not available"} / minute · environment</div>
          <div>Catalog result limit: {config?.read_only?.catalog_result_limit ?? "Not available"} · environment</div>
          <div>Live calls: {config?.live_calls_authorized ? "authorized" : "off"} · environment</div>
        </dl>
      </section>

      {features ? (
        <section className="surface-panel space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">AI feature toggles</h2>
              <p className="text-xs text-muted">
                Enable or pause individual AI capabilities without touching classic browse, cart, or checkout.
              </p>
            </div>
            {canManage ? (
              <Button
                disabled={saving}
                onClick={() => {
                  setSaving(true);
                  void updateAiConfig(features)
                    .then((res) => {
                      setFeatures(res.data.features);
                      pushToast({ title: "AI feature settings saved", tone: "success" });
                    })
                    .catch((err) =>
                      pushToast({ title: "Save failed", description: errorMessage(err), tone: "error" }),
                    )
                    .finally(() => setSaving(false));
                }}
              >
                {saving ? "Saving…" : "Save feature settings"}
              </Button>
            ) : (
              <Badge tone="neutral">Read-only (requires ai.manage)</Badge>
            )}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {FEATURE_LABELS.map((item) => (
              <label
                key={item.key}
                className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] p-3 text-sm"
              >
                <input
                  type="checkbox"
                  className="mt-1"
                  disabled={!canManage}
                  checked={Boolean(features[item.key])}
                  onChange={(e) =>
                    setFeatures({ ...features, [item.key]: e.target.checked })
                  }
                />
                <div>
                  <p className="font-medium">{item.label}</p>
                  <p className="text-xs text-muted">{item.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </section>
      ) : null}

      <section className="surface-panel p-4">
        <h2 className="mb-2 text-sm font-semibold">Configured safety & rate limits</h2>
        {limitEntries.length === 0 ? (
          <p className="text-xs text-muted">No explicit runtime limits returned.</p>
        ) : (
          <dl className="grid gap-2 sm:grid-cols-3 text-sm">
            {limitEntries.map(([k, v]) => (
              <div key={k} className="rounded-[var(--radius-md)] bg-[var(--color-surface-low)] p-3">
                <dt className="text-xs text-muted">{k.replace(/_/g, " ")}</dt>
                <dd className="font-semibold tabular-nums">{String(v)}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
    </div>
  );
}
