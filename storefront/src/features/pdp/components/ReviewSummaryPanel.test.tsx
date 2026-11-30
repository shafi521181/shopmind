import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReviewSummaryPanel } from "@/features/pdp/components/ReviewSummaryPanel";

const fetchMock = vi.fn();

vi.mock("@/services/live/review-summary-api", () => ({
  fetchProductReviewSummary: (...args: unknown[]) => fetchMock(...args),
}));

afterEach(() => {
  cleanup();
  fetchMock.mockReset();
});

describe("ReviewSummaryPanel", () => {
  it("shows neutral insufficient state", async () => {
    fetchMock.mockResolvedValue({
      product_id: 1,
      product_slug: "mug",
      status: "insufficient",
      message: "Not enough reviews to summarize",
      source_review_count: 1,
      min_reviews: 3,
      overall_sentiment: null,
      average_rating: null,
      summary_text: null,
      positives: [],
      complaints: [],
      is_ai_generated: false,
      label: null,
      provider: "local",
      model: "review-theme-v1",
      summary_version: "ai-rev-1.0",
      generated_at: null,
    });

    render(<ReviewSummaryPanel productSlug="mug" />);
    await waitFor(() => expect(screen.getByTestId("review-summary-insufficient")).toBeTruthy());
    expect(screen.getByText("Not enough reviews to summarize")).toBeTruthy();
  });

  it("labels AI-generated ready summaries and lists grounded themes", async () => {
    fetchMock.mockResolvedValue({
      product_id: 2,
      product_slug: "headphones",
      status: "ready",
      message: null,
      source_review_count: 4,
      min_reviews: 3,
      overall_sentiment: "positive",
      average_rating: 4.5,
      summary_text: "Based on 4 approved customer reviews (average 4.5/5).",
      positives: ["comfort", "battery"],
      complaints: ["case"],
      is_ai_generated: true,
      label: "AI-generated from approved customer reviews",
      provider: "local",
      model: "review-theme-v1",
      summary_version: "ai-rev-1.0",
      generated_at: "2026-11-23T00:00:00+00:00",
    });

    render(<ReviewSummaryPanel productSlug="headphones" />);
    await waitFor(() => expect(screen.getByTestId("review-summary-ready")).toBeTruthy());
    expect(screen.getByText("AI-generated from approved customer reviews")).toBeTruthy();
    expect(screen.getByText("comfort")).toBeTruthy();
    expect(screen.getByText("case")).toBeTruthy();
    expect(screen.getByText(/4 approved reviews/)).toBeTruthy();
  });
});
