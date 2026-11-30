import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FinanceDashboardPage } from "@/features/finance/FinanceDashboardPage";

vi.mock("@/context/UiContext", () => ({
  useUi: () => ({ pushToast: vi.fn() }),
}));

vi.mock("@/services/finance", () => ({
  fetchPaymentsReport: vi.fn(async () => ({ data: { captured_count: 2 } })),
  fetchLiabilities: vi.fn(async () => ({ data: { gift_card_outstanding_minor: 1000 } })),
  fetchReceivablesSummary: vi.fn(async () => ({ data: { open_balance_minor: 500 } })),
  fetchProfitability: vi.fn(async () => ({ data: { channel: "all" } })),
  listApprovals: vi.fn(async () => ({ data: [{ id: 1 }] })),
  listExceptions: vi.fn(async () => ({ data: [] })),
}));

afterEach(() => {
  cleanup();
});

describe("FinanceDashboardPage", () => {
  it("renders finance dashboard from report payloads", async () => {
    render(
      <MemoryRouter>
        <FinanceDashboardPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Finance dashboard")).toBeInTheDocument();
    expect(await screen.findByText("Pending approvals")).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 0));
  });
});
