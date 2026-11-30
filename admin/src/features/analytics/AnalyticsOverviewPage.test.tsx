import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AnalyticsOverviewPage } from "@/features/analytics/AnalyticsPages";

vi.mock("@/context/UiContext", () => ({
  useUi: () => ({ pushToast: vi.fn() }),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    hasPermission: (p: string) => p === "analytics.view" || p === "analytics.export",
    hasAnyPermission: () => true,
  }),
}));

vi.mock("@/services/analytics", () => ({
  fetchDashboard: vi.fn(async () => ({
    data: {
      timezone: "Asia/Dhaka",
      from: "2026-01-01",
      to: "2026-01-31",
      channel: "all",
      metrics: { orders_placed_count: 12, orders_placed_gmv_minor: 50000, customer_repeat_rate_bps: 2500 },
      definitions: {
        orders_placed_count: { label: "Orders count", source: "orders", notes: "Excludes cancelled" },
      },
      product_performance: [],
      category_performance: [],
      daily_series: [{ day: "2026-01-15", orders_count: 2, gmv_minor: 12000 }],
      anti_double_count: ["Excludes cancelled/returned/refunded orders"],
      limitations: ["Sample window only"],
    },
  })),
  fetchDefinitions: vi.fn(async () => ({ data: { orders_count: { label: "Orders" } } })),
  fetchRollups: vi.fn(async () => ({ data: [] })),
  fetchAnalyticsJobRuns: vi.fn(async () => ({ data: [] })),
  downloadAnalyticsCsv: vi.fn(async () => "metric,value\n"),
  runRollup: vi.fn(),
}));

afterEach(() => {
  cleanup();
});

describe("AnalyticsOverviewPage", () => {
  it("renders analytics metrics, formulas, and CSV export action", async () => {
    render(
      <MemoryRouter>
        <AnalyticsOverviewPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Business analytics")).toBeInTheDocument();
    expect(await screen.findAllByText(/Orders count/i)).not.toHaveLength(0);
    expect(screen.getByText("Export CSV")).toBeInTheDocument();
  });
});
