"use client";

import { useState } from "react";
import type { Product } from "@/types/catalog";
import { AIComparisonSummary } from "@/components/ai/AIComparisonSummary";
import { Button } from "@/components/ui/Button";
import {
  requestAiCompareSummary,
  type AiCompareSummaryResult,
} from "@/services/ai-compare";

/** AI summary is opt-in — never shown as a verified verdict by default. */
export function CompareAiPanel({ products }: { products: Product[] }) {
  const [result, setResult] = useState<AiCompareSummaryResult | null>(null);
  const [loading, setLoading] = useState(false);

  const request = async () => {
    setLoading(true);
    setResult({ state: "loading", title: "AI comparison notes" });
    const next = await requestAiCompareSummary(products, { enabled: true });
    setResult(next);
    setLoading(false);
  };

  return (
    <section className="space-y-3 rounded-2xl border border-ai-violet/20 bg-soft-violet/20 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[length:var(--text-headline-sm)] font-semibold text-charcoal">
            AI comparison notes
          </h2>
          <p className="mt-1 text-[length:var(--text-body-md)] text-gray">
            Optional assistance that restates catalog differences only. Not a purchase verdict.
          </p>
        </div>
        <Button
          variant="soft"
          size="sm"
          loading={loading}
          disabled={products.length < 2 || loading}
          onClick={request}
        >
          {result ? "Refresh AI notes" : "Generate AI notes"}
        </Button>
      </div>

      {result ? (
        <AIComparisonSummary
          state={result.state}
          title={result.title}
          summary={result.summary}
          bullets={result.bullets}
          onRetry={request}
        />
      ) : (
        <p className="text-[length:var(--text-label-md)] text-outline">
          Use the table for verified catalog attributes. Request AI notes only when you want assistance.
        </p>
      )}
    </section>
  );
}
