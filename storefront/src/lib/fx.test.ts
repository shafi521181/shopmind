import { describe, expect, it } from "vitest";
import { convertMinorHalfUp, isDisplayCurrency, majorToMinor, minorToMajor } from "./fx";

describe("fx convertMinorHalfUp", () => {
  it("converts deterministically with half-up", () => {
    expect(convertMinorHalfUp(10_000, "0.00820000")).toBe(82);
    expect(convertMinorHalfUp(12_345, "0.00820000")).toBe(101);
    expect(convertMinorHalfUp(5_000, "0.00650000")).toBe(33);
    expect(convertMinorHalfUp(100, "1")).toBe(100);
  });

  it("guards invalid rates by returning truncated source minor", () => {
    expect(convertMinorHalfUp(500, "nope")).toBe(500);
    expect(convertMinorHalfUp(-1, "0.01")).toBe(0);
  });

  it("validates display currencies and minor/major helpers", () => {
    expect(isDisplayCurrency("USD")).toBe(true);
    expect(isDisplayCurrency("JPY")).toBe(false);
    expect(majorToMinor(12.34)).toBe(1234);
    expect(minorToMajor(1234)).toBe(12.34);
  });
});
