import { afterEach, describe, expect, it, vi } from "vitest";
import { buildCartSnapshot, validateCouponCode } from "./cart";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("SF-HARDEN-1 fixture cart guards", () => {
  it("refuses fixture coupon validation in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(() => validateCouponCode("WELCOME100", 5000)).toThrow(/checkout fixtures/i);
  });

  it("refuses fixture cart snapshots in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(() => buildCartSnapshot([])).toThrow(/checkout fixtures/i);
  });
});
