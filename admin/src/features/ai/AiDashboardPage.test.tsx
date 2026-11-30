import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AiDashboardPage } from "@/features/ai/AiDashboardPage";

vi.mock("@/context/UiContext", () => ({
  useUi: () => ({ pushToast: vi.fn() }),
}));

vi.mock("@/services/ai-ops", () => ({
  fetchAiConfig: vi.fn(async () => ({
    data: {
      default_provider: "openai",
      mode_label: "assist",
      openai: { enabled: true, model: "gpt-test", api_key_configured: false, organization_configured: false },
      meilisearch: { enabled: true, host: "http://localhost", index: "products", key_configured: false },
    },
  })),
  fetchAiUsageSummary: vi.fn(async () => ({
    data: {
      total_requests: 3,
      failed_requests: 0,
      avg_latency_ms: 42,
      prompt_tokens_total: 120,
      completion_tokens_total: 45,
      by_endpoint: [{ endpoint: "assistant.chat", total: 3, failed: 0, avg_latency_ms: 42 }],
    },
  })),
  listAiApprovals: vi.fn(async () => ({ data: [] })),
  listAiEvaluations: vi.fn(async () => ({ data: [{ id: 9 }] })),
  listAiIncidents: vi.fn(async () => ({ data: [] })),
}));

afterEach(() => {
  cleanup();
});

describe("AiDashboardPage", () => {
  it("renders AI operations center honestly without exposing secrets", async () => {
    render(
      <MemoryRouter>
        <AiDashboardPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("AI operations center")).toBeInTheDocument();
    expect(screen.queryByText(/sk-/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Unavailable \(no API key\)/i)).toBeInTheDocument();
  });
});
