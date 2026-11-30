import { describe, expect, it } from "vitest";
import { listCampaigns } from "./campaigns";
import { resolveCampaignStatus } from "@/data/fixtures/campaigns";

describe("campaigns", () => {
  it("marks expired campaigns from endsAt", () => {
    const campaigns = listCampaigns();
    const expired = campaigns.find((c) => c.slug === "monsoon-home");
    expect(expired?.status).toBe("expired");
    expect(
      resolveCampaignStatus({
        ...expired!,
        endsAt: "2020-01-01T00:00:00.000Z",
      }),
    ).toBe("expired");
  });
});
