import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-client";
import { AiProductCard } from "./AiProductCard";
import { AiConcierge } from "./AiConcierge";
import { catalogImageUrl } from "./format";
import { readConciergeToken } from "./session-storage";
import type { ConciergeProduct } from "./types";

const { addItem, wishlistToggle, liveStartAiSession, liveAiChat, liveGetAiSession, liveAiCompare } = vi.hoisted(() => ({
  addItem: vi.fn(),
  wishlistToggle: vi.fn(),
  liveStartAiSession: vi.fn(),
  liveAiChat: vi.fn(),
  liveGetAiSession: vi.fn(),
  liveAiCompare: vi.fn(),
}));

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/providers/AuthProvider", () => ({
  useAuth: () => ({ user: null, hydrated: true }),
}));
vi.mock("@/providers/LiveCartProvider", () => ({
  useLiveCart: () => ({ addItem, pending: false }),
}));
vi.mock("@/providers/WishlistProvider", () => ({
  useWishlist: () => ({
    snapshot: { source: "api", items: [], collections: [] },
    hydrated: true,
    isSaved: () => false,
    toggle: wishlistToggle,
    remove: vi.fn(),
    refresh: vi.fn(),
  }),
}));
vi.mock("@/services/live/ai-api", () => ({
  liveStartAiSession,
  liveAiChat,
  liveGetAiSession,
  liveAiCompare,
}));

const linen: ConciergeProduct = {
  id: 17,
  title: "QA Linen Shirt",
  slug: "f1-1-qa-linen-shirt",
  priceAmountMinor: 199000,
  compareAtAmountMinor: 240000,
  currency: "BDT",
  availability: "in_stock",
  imageUrl: null,
  imageAlt: null,
  category: "Home & Artisanal Living",
  variants: [
    { id: 17, name: "Black / S", priceAmountMinor: 199000, currency: "BDT", availability: "low_stock", matchesRequest: false },
    { id: 18, name: "Black / M", priceAmountMinor: 199000, currency: "BDT", availability: "in_stock", matchesRequest: false },
  ],
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  window.localStorage.clear();
});

beforeEach(() => {
  addItem.mockResolvedValue({});
  liveStartAiSession.mockResolvedValue({ data: { session_token: "tok-1" } });
  liveGetAiSession.mockResolvedValue({ data: { messages: [] } });
  liveAiCompare.mockResolvedValue({ data: { products: [], attributes: [], disclaimer: "Comparison uses verified catalog attributes only." } });
});

describe("AiConcierge", () => {
  it("opens and closes from the launcher without creating a session", async () => {
    const user = userEvent.setup();
    render(<AiConcierge />);
    expect(liveStartAiSession).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Open shopping assistant" }));
    const panel = screen.getByRole("dialog", { name: "ShopMind AI" });
    expect(panel.className).toContain("max-md:h-[100dvh]");
    expect(panel.className).toContain("md:w-[440px]");
    expect(screen.getByText("Browsing:")?.parentElement?.textContent).toContain("ShopMind AI");
    expect(screen.getByText(/Hello\./)).toBeTruthy();
    expect(screen.queryByText(/Ayesha|Gulshan|Lumière|Encrypted/)).toBeNull();
    expect(screen.getByRole("button", { name: "Photo search unavailable" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Voice input unavailable" })).toBeDisabled();
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Open shopping assistant" }));
    });
    expect(liveStartAiSession).not.toHaveBeenCalled();
  });

  it("creates one session and continues it for the next message", async () => {
    const user = userEvent.setup();
    liveAiChat.mockImplementation(async (_token: string, message: string) => ({
      data: {
        message_id: `reply-${message}`,
        message: `Catalog reply for ${message}`,
        products: [],
        follow_ups: ["Tell me a size or color."],
        provider_mode: "sandbox",
        live_model_called: false,
        sandbox_response: "I can only help using products",
      },
    }));
    render(<AiConcierge />);
    await user.click(screen.getByRole("button", { name: "Open shopping assistant" }));
    await user.click(screen.getByRole("button", { name: /Show shirts under/ }));
    expect(await screen.findByText("Catalog reply for Show shirts under ৳2,000")).toBeTruthy();
    expect(screen.queryByText("I can only help using products")).toBeNull();
    expect(screen.getByText("Published catalog. A live model was not called.")).toBeTruthy();
    const composer = screen.getByLabelText("Message the catalog assistant");
    await user.type(composer, "Show available products");
    await user.keyboard("{Enter}");
    expect(await screen.findByText("Catalog reply for Show available products")).toBeTruthy();
    expect(liveStartAiSession).toHaveBeenCalledTimes(1);
    expect(liveAiChat).toHaveBeenNthCalledWith(1, "tok-1", "Show shirts under ৳2,000");
    expect(liveAiChat).toHaveBeenNthCalledWith(2, "tok-1", "Show available products");
  });

  it("keeps the draft and shows a cooldown on 429", async () => {
    const user = userEvent.setup();
    liveAiChat.mockRejectedValue(new ApiError("Slow down", 429, {}, "too_many", 30));
    render(<AiConcierge />);
    await user.click(screen.getByRole("button", { name: "Open shopping assistant" }));
    const composer = screen.getByLabelText("Message the catalog assistant");
    await user.type(composer, "Show available products");
    await user.keyboard("{Enter}");
    expect(await screen.findByText(/Wait \d+s/)).toBeTruthy();
    expect((composer as HTMLTextAreaElement).value).toBe("Show available products");
    expect(screen.queryByText("Show available products", { selector: "p" })).toBeNull();
    expect(liveStartAiSession).toHaveBeenCalledTimes(1);
    expect(liveAiChat).toHaveBeenCalledTimes(1);
  });

  it("drops an unauthorized stored session", async () => {
    window.localStorage.setItem(
      "shopmind.ai.concierge.v1",
      JSON.stringify({ token: "guest-token", owner: "guest" }),
    );
    liveGetAiSession.mockRejectedValue(new ApiError("Forbidden", 403, {}, "ai_session_forbidden"));
    const user = userEvent.setup();
    render(<AiConcierge />);
    await user.click(screen.getByRole("button", { name: "Open shopping assistant" }));
    expect(await screen.findByText(/not available for the current account/)).toBeTruthy();
    expect(window.localStorage.getItem("shopmind.ai.concierge.v1")).toBeNull();
  });

  it("restores history for the saved session without creating another", async () => {
    window.localStorage.setItem(
      "shopmind.ai.concierge.v1",
      JSON.stringify({ token: "guest-token", owner: "guest" }),
    );
    liveGetAiSession.mockResolvedValue({
      data: { messages: [{ id: 4, role: "assistant", content: "Restored catalog reply" }] },
    });
    const user = userEvent.setup();
    render(<AiConcierge />);
    await user.click(screen.getByRole("button", { name: "Open shopping assistant" }));
    expect(await screen.findByText("Restored catalog reply")).toBeTruthy();
    expect(liveStartAiSession).not.toHaveBeenCalled();
  });

  it("does not reuse a customer token after logout", () => {
    window.localStorage.setItem(
      "shopmind.ai.concierge.v1",
      JSON.stringify({ token: "customer-token", owner: "customer:9" }),
    );
    expect(readConciergeToken("guest")).toBeNull();
    expect(window.localStorage.getItem("shopmind.ai.concierge.v1")).toBeNull();
  });
});

describe("AiProductCard", () => {
  it("requires a variant before add to bag and renders catalog price and stock", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockResolvedValue(undefined);
    render(<AiProductCard product={linen} onAdd={onAdd} />);
    expect(screen.getByText("৳1,990")).toBeTruthy();
    expect(screen.getByText("৳2,400")).toBeTruthy();
    expect(screen.getByText("In stock")).toBeTruthy();
    expect(screen.getByRole("link", { name: "View Product" }).getAttribute("href")).toBe("/products/f1-1-qa-linen-shirt");
    const add = screen.getByRole("button", { name: "Add to Bag" });
    expect(add).toBeDisabled();
    await user.selectOptions(screen.getByLabelText("Variant"), "18");
    expect(add).toBeEnabled();
    await user.click(add);
    expect(onAdd).toHaveBeenCalledWith(18);
  });

  it("loads catalog files from the API origin", () => {
    expect(catalogImageUrl("http://127.0.0.1:8000/storage/catalog/a.png")).toMatch(/\/storage\/catalog\/a\.png$/);
    expect(catalogImageUrl("http://127.0.0.1:8000/storage/catalog/a.png")).not.toContain(":8000/");
  });

  it("blocks duplicate add-to-bag clicks and surfaces cart errors", async () => {
    const user = userEvent.setup();
    let resolveAdd: (value?: unknown) => void = () => undefined;
    const onAdd = vi.fn(
      () =>
        new Promise((resolve, reject) => {
          resolveAdd = (value) => {
            if (value instanceof Error) reject(value);
            else resolve(value);
          };
        }),
    );
    render(<AiProductCard product={{
      ...linen,
      variants: [{ id: 18, name: "Black / M", priceAmountMinor: 199000, currency: "BDT", availability: "in_stock", matchesRequest: true }],
    }} onAdd={onAdd} />);
    const add = screen.getByRole("button", { name: "Add to Bag" });
    await user.click(add);
    await user.click(add);
    expect(onAdd).toHaveBeenCalledTimes(1);
    resolveAdd(new Error("Variant unavailable"));
    expect(await screen.findByText("Variant unavailable")).toBeTruthy();
  });

  it("toggles wishlist through the shared provider", async () => {
    const user = userEvent.setup();
    render(<AiProductCard product={linen} onAdd={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Add to wishlist" }));
    expect(wishlistToggle).toHaveBeenCalledWith("17", undefined);
  });
});
