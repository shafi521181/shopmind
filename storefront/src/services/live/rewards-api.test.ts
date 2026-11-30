import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/lib/api-client", () => ({
  apiClient: vi.fn(),
}));

import { apiClient } from "@/lib/api-client";
import {
  liveAttachReferral,
  liveCreateReferral,
  liveLoyaltyQuote,
  liveRewardsBalance,
} from "./rewards-api";

describe("rewards-api", () => {
  beforeEach(() => {
    vi.mocked(apiClient).mockReset();
  });

  it("loads customer rewards balance from /me/rewards", async () => {
    vi.mocked(apiClient).mockResolvedValue({
      data: {
        loyalty: { id: 1, user_id: 9, points_balance: 120 },
        referrals: [{ id: 1, code: "REF-ABC", status: "pending", reward_status: "pending", reward_points: 100 }],
        rules: { loyalty_enabled: true, min_redeem_points: 100 },
      },
    } as never);

    const res = await liveRewardsBalance();
    expect(apiClient).toHaveBeenCalledWith(
      expect.objectContaining({ path: "/me/rewards" }),
    );
    expect(res.data.loyalty.points_balance).toBe(120);
  });

  it("posts referral create and attach without client balances", async () => {
    vi.mocked(apiClient).mockResolvedValue({ data: { code: "REF-X" } } as never);
    await liveCreateReferral();
    expect(apiClient).toHaveBeenCalledWith(
      expect.objectContaining({ path: "/me/rewards/referrals", method: "POST" }),
    );

    await liveAttachReferral("REF-X");
    expect(apiClient).toHaveBeenCalledWith(
      expect.objectContaining({
        path: "/me/rewards/referrals/attach",
        method: "POST",
        body: { code: "REF-X" },
      }),
    );
  });

  it("quotes redeemable points from merchandise subtotal", async () => {
    vi.mocked(apiClient).mockResolvedValue({
      data: {
        enabled: true,
        available: 500,
        max_redeemable: 200,
        min_redeem: 100,
        points_per_100_minor: 1,
      },
    } as never);

    const res = await liveLoyaltyQuote(10_000);
    expect(apiClient).toHaveBeenCalledWith(
      expect.objectContaining({
        path: "/me/rewards/loyalty/quote",
        method: "POST",
        body: { subtotal_amount_minor: 10_000 },
        csrf: true,
      }),
    );
    expect(res.data.max_redeemable).toBe(200);
  });
});
