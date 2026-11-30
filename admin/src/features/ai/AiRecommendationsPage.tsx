import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { fetchRecommendationConfig } from "@/services/ai-ops";

export function AiRecommendationsPage() {
  const { pushToast } = useUi();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetchRecommendationConfig()
      .then((res) => setData(res.data))
      .catch((err) =>
        pushToast({ title: "Recommendation config failed", description: errorMessage(err), tone: "error" }),
      )
      .finally(() => setLoading(false));
  }, [pushToast]);

  const strategy = String(data?.strategy ?? "category_popularity_and_eligibility");
  const eligibleOnly = Boolean(data?.only_published_in_stock ?? true);
  const rules = Array.isArray(data?.rules) ? (data?.rules as string[]) : [];
  const entries = Object.entries(data ?? {}).filter(([k]) => k !== "rules");

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "AI", to: "/ai" }, { label: "Recommendations" }]}
        title="AI recommendation policy"
        description="Grounded recommendation rules using live catalog eligibility and stock — never synthetic conversion claims."
      />
      {loading ? (
        <div className="surface-panel p-6">
          <Spinner label="Loading recommendation policy…" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <section className="surface-panel space-y-3 p-4 text-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Active engine policy</h2>
              <Badge tone="success">{eligibleOnly ? "Grounded stock-checked" : "Standard"}</Badge>
            </div>
            <p className="text-muted">Strategy: <span className="font-mono text-xs">{strategy}</span></p>
            <dl className="grid gap-2 sm:grid-cols-2">
              {entries.map(([k, v]) => (
                <div key={k} className="rounded-[var(--radius-md)] bg-[var(--color-surface-low)] p-3">
                  <dt className="text-xs text-muted">{k.replace(/_/g, " ")}</dt>
                  <dd className="mt-0.5 font-medium break-words">
                    {typeof v === "object" ? JSON.stringify(v) : String(v)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="surface-panel space-y-3 p-4 text-sm">
            <h2 className="font-semibold">Eligibility guardrails</h2>
            {rules.length > 0 ? (
              <ul className="list-disc space-y-1 pl-4 text-xs text-muted">
                {rules.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            ) : (
              <ul className="list-disc space-y-1 pl-4 text-xs text-muted">
                <li>Only `published` products with `ai_recommendation_eligible = true` are returned.</li>
                <li>Live price and warehouse availability always override cached AI output.</li>
                <li>Cross-sell and upsell fallback uses M4 product relations.</li>
              </ul>
            )}
            <Link
              to="/commerce/catalog/products"
              className="inline-block text-xs font-semibold text-[var(--color-primary)] hover:underline"
            >
              Manage product eligibility in Catalog PIM →
            </Link>
          </section>
        </div>
      )}
    </div>
  );
}
