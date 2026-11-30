import { describe, expect, it } from "vitest";
import { formatCount, formatMinor } from "@/lib/money";

describe("money helpers", () => {
  it("formats minor units without inventing values", () => {
    expect(formatMinor(null)).toBe("—");
    expect(formatMinor(12500)).toContain("125");
    expect(formatCount(12)).toBe("12");
  });
});
