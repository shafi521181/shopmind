import { describe, expect, it } from "vitest";
import { runAiSearch } from "./ai-search";

describe("runAiSearch", () => {
  it("returns empty guidance without inventing products", async () => {
    const result = await runAiSearch({ q: "" });
    expect(result.status).toBe("empty");
    expect(result.matches).toEqual([]);
  });

  it("uses keyword mode for short queries without fake intent", async () => {
    const result = await runAiSearch({ q: "teak", mode: "keyword" });
    expect(result.mode).toBe("keyword");
    expect(result.intent).toBeUndefined();
    expect(result.matches.length).toBeGreaterThan(0);
  });

  it("returns AI intent for natural-language budget queries", async () => {
    const result = await runAiSearch({
      q: "I need wireless headphones under 15000 for commute",
      mode: "ai",
    });
    expect(result.mode).toBe("ai");
    expect(result.intent?.summary).toBeTruthy();
    expect(result.status === "ok" || result.status === "ambiguous").toBe(true);
  });
});
