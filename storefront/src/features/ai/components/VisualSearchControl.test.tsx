import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VisualSearchControl } from "@/features/ai/components/VisualSearchControl";
import { ApiError } from "@/lib/api-client";

const runMock = vi.fn();

vi.mock("@/services/live/visual-search-api", () => ({
  runVisualSearch: (...args: unknown[]) => runMock(...args),
}));

afterEach(() => {
  cleanup();
  runMock.mockReset();
});

beforeEach(() => {
  Object.defineProperty(URL, "createObjectURL", {
    writable: true,
    configurable: true,
    value: vi.fn(() => "blob:preview"),
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    writable: true,
    configurable: true,
    value: vi.fn(),
  });
});

describe("VisualSearchControl", () => {
  it("shows loading then ranked results", async () => {
    runMock.mockResolvedValue({
      query: { retained: false },
      provider: "local",
      model: "hist-edge-v1",
      feature_kind: "deterministic_histogram_edge",
      neural_quality: "UNVERIFIED",
      visual_available: true,
      result_count: 1,
      products: [
        {
          id: 9,
          slug: "red-chair",
          title: "Red Chair",
          visual_score: 0.91,
          price_amount_minor: 250000,
          currency_code: "BDT",
        },
      ],
      live_ai_called: false,
    });

    render(<VisualSearchControl />);
    const input = screen.getByLabelText("Upload image for visual search");
    const file = new File([new Uint8Array([1, 2, 3])], "chair.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });

    expect(screen.getByTestId("visual-search-loading")).toBeTruthy();
    await waitFor(() => expect(screen.getByTestId("visual-search-results")).toBeTruthy());
    expect(screen.getByText("Red Chair")).toBeTruthy();
    expect(screen.getByTestId("visual-search-results").textContent).toMatch(/neural quality UNVERIFIED/i);
  });

  it("shows invalid-image state", async () => {
    runMock.mockRejectedValue(new ApiError("Unsupported or malformed image.", 422, {}, "invalid_image"));
    render(<VisualSearchControl />);
    const input = screen.getByLabelText("Upload image for visual search");
    fireEvent.change(input, {
      target: { files: [new File([new Uint8Array([1])], "bad.png", { type: "image/png" })] },
    });
    await waitFor(() => expect(screen.getByTestId("visual-search-invalid")).toBeTruthy());
  });

  it("shows empty-result state", async () => {
    runMock.mockResolvedValue({
      query: { retained: false },
      provider: "local",
      model: "hist-edge-v1",
      feature_kind: "deterministic_histogram_edge",
      neural_quality: "UNVERIFIED",
      visual_available: true,
      result_count: 0,
      products: [],
      live_ai_called: false,
      note: "No visually similar products found.",
    });
    render(<VisualSearchControl />);
    fireEvent.change(screen.getByLabelText("Upload image for visual search"), {
      target: { files: [new File([new Uint8Array([1])], "q.png", { type: "image/png" })] },
    });
    await waitFor(() => expect(screen.getByTestId("visual-search-empty")).toBeTruthy());
  });
});
