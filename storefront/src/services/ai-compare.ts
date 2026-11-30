import type { Product } from "@/types/catalog";
import { buildCompareMatrix } from "@/lib/compare-matrix";
import type { AIPanelState } from "@/components/ai/AIComparisonSummary";

export type AiCompareSummaryResult = {
  state: AIPanelState;
  title: string;
  summary?: string;
  bullets?: string[];
};

/**
 * Explicit AI comparison service — never auto-render as verified fact.
 * Fixture mode only restates known catalog differences; does not invent specs.
 */
export async function requestAiCompareSummary(
  products: Product[],
  options?: { enabled?: boolean },
): Promise<AiCompareSummaryResult> {
  if (options?.enabled === false) {
    return {
      state: "unavailable",
      title: "AI comparison summary",
    };
  }

  if (products.length < 2) {
    return {
      state: "unavailable",
      title: "AI comparison summary",
      summary: "Add at least two products with catalog data to request a summary.",
    };
  }

  const allow =
    process.env.NEXT_PUBLIC_USE_CATALOG_FIXTURES !== "false" &&
    (process.env.NEXT_PUBLIC_USE_AI_COMPARE_FIXTURES === "true" ||
      process.env.NODE_ENV !== "production" ||
      process.env.NEXT_PUBLIC_USE_CATALOG_FIXTURES === "true");

  if (!allow) {
    return {
      state: "unavailable",
      title: "AI comparison summary",
    };
  }

  // Simulated latency for UI states in fixture mode
  await new Promise((r) => setTimeout(r, 250));

  const matrix = buildCompareMatrix(products);
  const diffs = matrix.filter((row) => row.differs).slice(0, 5);

  if (!diffs.length) {
    return {
      state: "ready",
      title: "AI comparison notes",
      summary:
        "Based only on shared catalog attributes, no verified differences were found. Missing fields are omitted — not assumed.",
      bullets: [
        "This is assistance, not a purchase verdict.",
        "Confirm price and stock on each product page.",
      ],
    };
  }

  return {
    state: "ready",
    title: "AI comparison notes",
    summary:
      "The following points restate verified catalog differences only. They are not an official ranking or warranty claim.",
    bullets: diffs.map((row) => {
      const parts = products.map((product, i) => {
        const cell = row.cells[i];
        const value = cell?.missing ? "not listed" : cell?.value;
        return `${product.title}: ${value}`;
      });
      return `${row.label} — ${parts.join(" · ")}`;
    }),
  };
}
