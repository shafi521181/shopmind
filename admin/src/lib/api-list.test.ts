import { describe, expect, it } from "vitest";
import { toMinor, unwrapList } from "@/lib/api-list";

describe("api-list helpers", () => {
  it("unwraps nested Laravel list envelopes", () => {
    expect(unwrapList([{ id: 1 }])).toEqual([{ id: 1 }]);
    expect(unwrapList({ data: [{ id: 2 }] })).toEqual([{ id: 2 }]);
    expect(unwrapList({ data: { data: [{ id: 3 }] } })).toEqual([{ id: 3 }]);
    expect(unwrapList(null)).toEqual([]);
  });

  it("converts major BDT to minor units", () => {
    expect(toMinor("199.50")).toBe(19950);
    expect(toMinor(10)).toBe(1000);
    expect(toMinor("x")).toBe(0);
  });
});
