import { afterEach, describe, expect, it, vi } from "vitest";
import { createEmptyDraft, placeOrder } from "./checkout";

vi.mock("@/services/live/checkout-api", () => ({
  liveStartCheckout: vi.fn(async () => {
    throw new Error("checkout_api_unavailable");
  }),
  liveSubmitCheckout: vi.fn(),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("SF-HARDEN-1 placeOrder", () => {
  it("fails closed on API error when checkout fixtures are disabled", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_INTEGRATION_MODE", "hybrid");
    vi.stubEnv("NEXT_PUBLIC_USE_CHECKOUT_FIXTURES", "true");

    const draft = createEmptyDraft();
    draft.email = "guest@example.com";
    draft.contactName = "Guest";
    draft.phone = "01712345678";
    draft.address = {
      name: "Guest",
      phone: "01712345678",
      addressLine1: "House 12, Road 4",
      division: "Dhaka",
      district: "Dhaka",
      area: "Gulshan",
    };
    draft.shippingMethodId = "standard";
    draft.paymentMethodId = "cod";

    const result = await placeOrder({
      draft,
      lines: [],
      idempotencyKey: "sf-harden-1",
    });

    expect(result.ok).toBe(false);
    expect(result.source).toBe("api");
    if (!result.ok) {
      expect(result.message).toMatch(/checkout_api_unavailable|Checkout failed/i);
    }
  });
});
