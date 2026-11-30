import { describe, expect, it } from "vitest";
import { detectLocaleHint, sanitizeAiText } from "./sanitize-ai-text";

describe("sanitizeAiText", () => {
  it("strips html and control characters", () => {
    expect(sanitizeAiText("<b>Hello</b>\u0000 world")).toBe("Hello world");
  });
});

describe("detectLocaleHint", () => {
  it("detects Bangla and English", () => {
    expect(detectLocaleHint("headphones under 15000")).toBe("en");
    expect(detectLocaleHint("ওয়্যারলেস হেডফোন চাই")).toBe("bn");
    expect(detectLocaleHint("gift under ৳5000 দয়া করে")).toBe("mixed");
  });
});
