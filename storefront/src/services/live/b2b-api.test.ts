import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/lib/api-client", () => ({
  apiClient: vi.fn(),
}));

import { apiClient } from "@/lib/api-client";
import { liveB2bPriceQuote, liveB2bStatus } from "./b2b-api";

describe("b2b-api", () => {
  beforeEach(() => {
    vi.mocked(apiClient).mockReset();
  });

  it("loads B2B eligibility status", async () => {
    vi.mocked(apiClient).mockResolvedValue({
      data: { eligible: true, company: { id: 3, name: "Acme", status: "active" } },
    } as never);

    const res = await liveB2bStatus();
    expect(apiClient).toHaveBeenCalledWith(
      expect.objectContaining({ path: "/me/b2b/status", cache: "no-store" }),
    );
    expect(res.data.eligible).toBe(true);
  });

  it("quotes unit price for quantity without trusting client amounts", async () => {
    vi.mocked(apiClient).mockResolvedValue({
      data: {
        product_variant_id: 12,
        quantity: 10,
        catalog_unit_price_amount_minor: 100000,
        unit_price_amount_minor: 70000,
        pricing_source: "contract",
        currency_code: "BDT",
        company_id: 3,
      },
    } as never);

    const res = await liveB2bPriceQuote(12, 10);
    expect(apiClient).toHaveBeenCalledWith(
      expect.objectContaining({
        path: "/me/b2b/pricing/quote",
        method: "POST",
        csrf: true,
        body: { product_variant_id: 12, quantity: 10 },
      }),
    );
    expect(res.data.unit_price_amount_minor).toBe(70000);
  });
});
