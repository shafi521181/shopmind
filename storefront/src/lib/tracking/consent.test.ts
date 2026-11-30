import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_CONSENT,
  hasDecidedConsent,
  readTrackingConsent,
  writeTrackingConsent,
} from "./consent";

describe("tracking consent storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("defaults to denied until the shopper decides", () => {
    expect(readTrackingConsent()).toEqual(DEFAULT_CONSENT);
    expect(hasDecidedConsent(readTrackingConsent())).toBe(false);
  });

  it("persists analytics and advertising independently", () => {
    const saved = writeTrackingConsent({ analytics: true, advertising: false });
    expect(saved.analytics).toBe(true);
    expect(saved.advertising).toBe(false);
    expect(hasDecidedConsent(saved)).toBe(true);
    expect(readTrackingConsent().analytics).toBe(true);
    expect(readTrackingConsent().advertising).toBe(false);
  });
});
