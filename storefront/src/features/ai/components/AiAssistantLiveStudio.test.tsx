import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-client";
import { AiAssistantLiveStudio } from "./AiAssistantLiveStudio";

const { addItem, liveStartAiSession, liveAiChat, liveGetAiSession, liveAiCompare } = vi.hoisted(() => ({
  addItem: vi.fn(),
  liveStartAiSession: vi.fn(),
  liveAiChat: vi.fn(),
  liveGetAiSession: vi.fn(),
  liveAiCompare: vi.fn(),
}));

vi.mock("next/navigation", () => ({ usePathname: () => "/ai" }));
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
    toggle: vi.fn(),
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

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  window.localStorage.clear();
});

beforeEach(() => {
  addItem.mockResolvedValue({});
  liveStartAiSession.mockResolvedValue({ data: { session_token: "studio-tok" } });
  liveGetAiSession.mockResolvedValue({ data: { messages: [] } });
  liveAiCompare.mockResolvedValue({
    data: { products: [], attributes: [], disclaimer: "Comparison uses verified catalog attributes only." },
  });
});

describe("AiAssistantLiveStudio", () => {
  it("wires suggested prompts to the live chat API and renders catalog products", async () => {
    const user = userEvent.setup();
    liveAiChat.mockResolvedValue({
      data: {
        message_id: "m1",
        message: "Here are published matches from the catalog.",
        products: [
          {
            id: 42,
            title: "Aarong Silk Saree",
            slug: "aarong-silk-saree",
            price_amount_minor: 1250000,
            currency: "BDT",
            availability: "in_stock",
            image_url: null,
            category: "Saree",
            variants: [
              {
                id: 99,
                name: "Default",
                price_amount_minor: 1250000,
                currency: "BDT",
                availability: "in_stock",
                matches_request: true,
              },
            ],
          },
        ],
        follow_ups: ["Show similar sarees"],
        provider_mode: "sandbox",
        live_model_called: false,
        fallback_reason: "openai_unauthorized",
      },
    });

    render(<AiAssistantLiveStudio />);
    expect(document.querySelector('[data-ai-studio="live"]')).toBeTruthy();
    expect(screen.queryByText(/Lumière|Encrypted|Gulshan Atelier/i)).toBeNull();

    await user.click(screen.getByRole("button", { name: /Show shirts under/ }));
    expect(await screen.findByText("Here are published matches from the catalog.")).toBeTruthy();
    expect(screen.getAllByText("Aarong Silk Saree").length).toBeGreaterThan(0);
    expect(screen.getAllByText("৳12,500").length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("link", { name: "View Product" })[0]?.getAttribute("href"),
    ).toBe("/products/aarong-silk-saree");
    expect(liveStartAiSession).toHaveBeenCalledTimes(1);
    expect(liveAiChat).toHaveBeenCalledWith("studio-tok", "Show shirts under ৳2,000");
    expect(screen.getAllByText(/Catalog sandbox|live model was not/i).length).toBeGreaterThan(0);
  });

  it("blocks duplicate sends while a request is pending and supports new conversation", async () => {
    const user = userEvent.setup();
    let resolveChat: (value: unknown) => void = () => undefined;
    liveAiChat.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveChat = resolve;
        }),
    );

    render(<AiAssistantLiveStudio />);
    const composer = screen.getByLabelText("Message the catalog assistant");
    await user.type(composer, "Show available products");
    await user.keyboard("{Enter}");
    expect(await screen.findByText("Looking through the catalog…")).toBeTruthy();
    await user.keyboard("{Enter}");
    expect(liveAiChat).toHaveBeenCalledTimes(1);

    resolveChat({
      data: {
        message_id: "m2",
        message: "Catalog reply",
        products: [],
        follow_ups: [],
        provider_mode: "sandbox",
        live_model_called: false,
      },
    });
    await waitFor(() => expect(screen.getByText("Catalog reply")).toBeTruthy());

    await user.click(screen.getByRole("button", { name: /New conversation/i }));
    await waitFor(() => {
      expect(screen.queryByText("Catalog reply")).toBeNull();
      expect(window.localStorage.getItem("shopmind.ai.concierge.v1")).toBeNull();
    });
  });

  it("adds the selected variant through LiveCart", async () => {
    const user = userEvent.setup();
    liveAiChat.mockResolvedValue({
      data: {
        message_id: "m3",
        message: "One match",
        products: [
          {
            id: 7,
            title: "QA Tee",
            slug: "qa-tee",
            price_amount_minor: 99000,
            currency: "BDT",
            availability: "in_stock",
            variants: [
              {
                id: 71,
                name: "M",
                price_amount_minor: 99000,
                currency: "BDT",
                availability: "in_stock",
                matches_request: true,
              },
            ],
          },
        ],
        provider_mode: "sandbox",
        live_model_called: false,
      },
    });

    render(<AiAssistantLiveStudio />);
    await user.click(screen.getByRole("button", { name: /Show available products/ }));
    expect(await screen.findByText("QA Tee")).toBeTruthy();
    const addButtons = screen.getAllByRole("button", { name: "Add to Bag" });
    await user.click(addButtons[0]!);
    expect(addItem).toHaveBeenCalledWith(71, 1);
  });

  it("continues a multi-turn session on one token and restores history", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      "shopmind.ai.concierge.v1",
      JSON.stringify({
        token: "studio-tok",
        owner: "guest",
        messages: [{ id: "prior", role: "assistant", content: "Prior catalog reply", products: [] }],
      }),
    );
    liveGetAiSession.mockResolvedValue({
      data: {
        messages: [
          { id: 1, role: "user", content: "Show shirts" },
          { id: 2, role: "assistant", content: "Prior catalog reply" },
        ],
      },
    });
    liveAiChat.mockImplementation(async (_token: string, message: string) => ({
      data: {
        message_id: `reply-${message}`,
        message: `Follow-up for ${message}`,
        products: [],
        follow_ups: ["Narrow the budget?"],
        provider_mode: "sandbox",
        live_model_called: false,
      },
    }));

    render(<AiAssistantLiveStudio />);
    expect(await screen.findByText("Prior catalog reply")).toBeTruthy();
    expect(liveStartAiSession).not.toHaveBeenCalled();

    const composer = screen.getByLabelText("Message the catalog assistant");
    await user.type(composer, "Need size M");
    await user.keyboard("{Enter}");
    expect(await screen.findByText("Follow-up for Need size M")).toBeTruthy();
    expect(liveAiChat).toHaveBeenCalledWith("studio-tok", "Need size M");
    expect(liveStartAiSession).not.toHaveBeenCalled();
    expect(await screen.findByRole("button", { name: /Narrow the budget/ })).toBeTruthy();
  });

  it("shows empty catalog status without inventing products and keeps draft on network failure", async () => {
    const user = userEvent.setup();
    liveAiChat
      .mockResolvedValueOnce({
        data: {
          message_id: "empty-1",
          message: "No published products match this request.",
          products: [],
          follow_ups: [],
          provider_mode: "sandbox",
          live_model_called: false,
          fallback_reason: "openai_unauthorized",
        },
      })
      .mockRejectedValueOnce(new ApiError("timeout", 0, {}, "timeout"));

    render(<AiAssistantLiveStudio />);
    await user.click(screen.getByRole("button", { name: /Show available products/ }));
    expect(await screen.findByText("No published products match this request.")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toMatch(/No matching published products/);
    expect(screen.queryByRole("button", { name: "Add to Bag" })).toBeNull();
    expect(screen.queryByText(/Lumière|fixture/i)).toBeNull();

    const composer = screen.getByLabelText("Message the catalog assistant");
    await user.clear(composer);
    await user.type(composer, "Black shirt size S");
    await user.keyboard("{Enter}");
    expect((await screen.findByRole("alert")).textContent).toMatch(/Network unavailable/);
    expect((composer as HTMLTextAreaElement).value).toBe("Black shirt size S");
  });

  it("compares catalog products through the live compare endpoint", async () => {
    const user = userEvent.setup();
    liveAiChat.mockResolvedValue({
      data: {
        message_id: "cmp-1",
        message: "Two matches",
        products: [
          {
            id: 11,
            title: "Shirt A",
            slug: "shirt-a",
            price_amount_minor: 120000,
            availability: "in_stock",
            variants: [{ id: 111, name: "S", price_amount_minor: 120000, availability: "in_stock", matches_request: true }],
          },
          {
            id: 12,
            title: "Shirt B",
            slug: "shirt-b",
            price_amount_minor: 140000,
            availability: "low_stock",
            variants: [{ id: 121, name: "S", price_amount_minor: 140000, availability: "low_stock", matches_request: true }],
          },
        ],
        provider_mode: "sandbox",
        live_model_called: false,
      },
    });
    liveAiCompare.mockResolvedValue({
      data: {
        disclaimer: "Comparison uses verified catalog attributes only.",
        attributes: [{ attribute: "Price", values: { a: "৳1,200", b: "৳1,400" } }],
      },
    });

    render(<AiAssistantLiveStudio />);
    await user.click(screen.getByRole("button", { name: /Show shirts under/ }));
    expect(await screen.findByText("Two matches")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /Compare these products/ }));
    expect(await screen.findByText(/verified catalog attributes/)).toBeTruthy();
    expect(screen.getByText(/Price:/)).toBeTruthy();
    expect(liveAiCompare).toHaveBeenCalledWith([11, 12]);
  });
});
