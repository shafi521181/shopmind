import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

const apiClient = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api-client", () => ({
  apiClient: (...args: unknown[]) => apiClient(...args),
  ApiError: class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  },
}));

import { SearchBar } from "./SearchBar";

const payload = {
  data: {
    query: "sare",
    groups: {
      queries: [{ label: "saree", q: "saree", url: "/search?q=saree" }],
      products: [
        {
          id: 24,
          name: "Pistachio Cotton Saree",
          slug: "pistachio-cotton-saree",
          url: "/products/pistachio-cotton-saree",
          image_url: null,
          price: {
            amount_minor: 225000,
            formatted: "2250.00",
            compare_at_formatted: "2500.00",
            compare_at_amount_minor: 250000,
          },
          brand: { name: "Aarong", slug: "aarong" },
        },
      ],
      brands: [{ id: 24, name: "Aarong", slug: "aarong", url: "/brands/aarong" }],
      categories: [{ id: 24, name: "Saree", slug: "saree", url: "/categories/saree" }],
    },
  },
};

describe("SearchBar suggestions", () => {
  beforeEach(() => {
    push.mockReset();
    apiClient.mockReset();
    apiClient.mockResolvedValue(payload);
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("debounces a request and navigates the highlighted suggestion", async () => {
    render(<SearchBar />);
    const input = screen.getByRole("combobox", { name: "Search products" });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "sare" } });
    expect(apiClient).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    expect(apiClient).toHaveBeenCalledTimes(1);
    expect(String(apiClient.mock.calls[0][0].path)).toContain("q=sare");

    expect(screen.getByRole("option", { name: "saree" })).toBeInTheDocument();
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/search?q=saree");
  });

  it("submits the typed Bangla query when nothing is highlighted", () => {
    render(<SearchBar />);
    const input = screen.getByRole("combobox", { name: "Search products" });
    fireEvent.change(input, { target: { value: "  শাড়ি  " } });
    fireEvent.submit(input.closest("form")!);
    expect(push).toHaveBeenCalledWith(`/search?q=${encodeURIComponent("শাড়ি")}`);
  });

  it("shows an error instead of an empty success when suggestions fail", async () => {
    apiClient.mockRejectedValue(new Error("down"));
    render(<SearchBar />);
    const input = screen.getByRole("combobox", { name: "Search products" });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "saree" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Suggestions are unavailable");
  });

  it("navigates brand and category suggestions", async () => {
    render(<SearchBar />);
    const input = screen.getByRole("combobox", { name: "Search products" });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "sare" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    fireEvent.click(screen.getByRole("option", { name: "Aarong" }));
    expect(push).toHaveBeenCalledWith("/brands/aarong");
    fireEvent.blur(input);
    fireEvent.focus(input);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    fireEvent.click(screen.getByRole("option", { name: "Saree" }));
    expect(push).toHaveBeenCalledWith("/categories/saree");
  });

  it("ignores a stale suggestion response", async () => {
    let resolveSlow: ((value: unknown) => void) | undefined;
    apiClient.mockImplementation(({ path }: { path: string }) => {
      if (path.includes("q=slow")) {
        return new Promise((resolve) => {
          resolveSlow = resolve;
        });
      }
      return Promise.resolve(payload);
    });
    render(<SearchBar />);
    const input = screen.getByRole("combobox", { name: "Search products" });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "slow" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    fireEvent.change(input, { target: { value: "sare" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    resolveSlow?.({
      data: {
        query: "slow",
        groups: {
          queries: [{ label: "stale-result", q: "stale-result", url: "/search?q=stale" }],
          products: [],
          brands: [],
          categories: [],
        },
      },
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByRole("option", { name: "saree" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "stale-result" })).not.toBeInTheDocument();
  });

  it("closes suggestions with Escape", async () => {
    render(<SearchBar />);
    const input = screen.getByRole("combobox", { name: "Search products" });
    fireEvent.focus(input);
    expect(input).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input).toHaveAttribute("aria-expanded", "false");
  });
});
