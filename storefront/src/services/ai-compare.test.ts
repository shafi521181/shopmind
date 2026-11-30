import { describe, expect, it } from "vitest";
import { requestAiCompareSummary } from "./ai-compare";
import { fixtureProducts } from "@/data/fixtures/catalog";

describe("requestAiCompareSummary", () => {
  it("stays unavailable when disabled", async () => {
    const result = await requestAiCompareSummary(fixtureProducts.slice(0, 2), {
      enabled: false,
    });
    expect(result.state).toBe("unavailable");
  });

  it("only restates catalog differences when enabled", async () => {
    const audio = fixtureProducts.filter((p) => p.categoryId === "cat-audio");
    const result = await requestAiCompareSummary(audio.slice(0, 2), {
      enabled: true,
    });
    expect(result.state).toBe("ready");
    expect(result.summary?.toLowerCase()).toContain("catalog");
    expect(result.bullets?.some((b) => /invent/i.test(b))).toBeFalsy();
  });
});
