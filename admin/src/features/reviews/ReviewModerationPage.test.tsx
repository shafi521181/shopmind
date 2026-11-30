import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReviewModerationPage } from "@/features/reviews/ReviewsPages";

vi.mock("@/context/UiContext", () => ({
  useUi: () => ({ pushToast: vi.fn() }),
}));

vi.mock("@/services/reviews", () => ({
  listReviews: vi.fn(async () => ({
    data: [
      {
        id: 3,
        product_id: 10,
        rating: 5,
        title: "Great laptop",
        body: "Solid build",
        status: "pending",
      },
    ],
  })),
  moderateReview: vi.fn(),
  getReview: vi.fn(),
  reviewAnalytics: vi.fn(),
}));

afterEach(() => {
  cleanup();
});

describe("ReviewModerationPage", () => {
  it("renders pending reviews for moderation", async () => {
    render(
      <MemoryRouter>
        <ReviewModerationPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Review moderation")).toBeInTheDocument();
    expect(await screen.findByText("Great laptop")).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 0));
  });
});
