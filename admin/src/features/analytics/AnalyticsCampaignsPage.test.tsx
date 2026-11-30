import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AnalyticsCampaignsPage } from "@/features/analytics/AnalyticsPages";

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
      metrics: {
        campaign_discount_amount_minor: 15000,
        conversion_rate_bps: 1200,
        abandoned_carts_count: 3,
        orders_placed_gmv_minor: 500000,
        orders_placed_count: 4,
      },
      definitions: {},
      product_performance: [],
      category_performance: [],
      daily_series: [],
    },
  })),
  fetchCampaignAnalytics: vi.fn(async () => ({
    data: {
      currency_code: "BDT",
      from: "2026-01-01",
      to: "2026-01-31",
      channel: "all",
      campaigns: [
        {
          campaign_id: 7,
          name: "Flash Test",
          status: "active",
          currency_code: "BDT",
          applications_count: 2,
          attributed_orders_count: 1,
          discount_amount_minor: 15000,
          attributed_gmv_minor: 500000,
          metric_quality: {
            impressions: "unavailable",
            clicks: "unavailable",
            attributed_gmv_minor: "tracked",
          },
        },
      ],
      totals: {
        currency_code: "BDT",
        campaigns_with_attribution: 1,
        applications_count: 2,
        attributed_orders_count: 1,
        discount_amount_minor: 15000,
        attributed_gmv_minor: 500000,
      },
      metric_quality: {
        impressions: "unavailable",
        clicks: "unavailable",
        roas: "unavailable",
        attributed_gmv_minor: "tracked",
      },
    },
  })),
  fetchDefinitions: vi.fn(async () => ({ data: {} })),
  fetchRollups: vi.fn(async () => ({ data: [] })),
  fetchAnalyticsJobRuns: vi.fn(async () => ({ data: [] })),
  downloadAnalyticsCsv: vi.fn(async () => ""),
  runRollup: vi.fn(),
}));

afterEach(() => {
  cleanup();
});

describe("AnalyticsCampaignsPage REC-FINAL", () => {
  it("renders attribution table with BDT GMV and unavailable ad metrics", async () => {
    render(
      <MemoryRouter>
        <AnalyticsCampaignsPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Campaigns & conversion funnel")).toBeInTheDocument();
    expect(await screen.findByText("Flash Test")).toBeInTheDocument();
    expect(screen.getByText(/Settlement currency: BDT/i)).toBeInTheDocument();
    expect(screen.getAllByText(/unavailable/i).length).toBeGreaterThan(0);
  });
});
