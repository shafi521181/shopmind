import { describe, expect, it } from "vitest";
import { searchFaqs, submitSupportTicket } from "./support";

describe("searchFaqs", () => {
  it("filters by keyword", () => {
    const results = searchFaqs("password");
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((f) => /password|login|account/i.test(`${f.question} ${f.answer}`))).toBe(
      true,
    );
  });
});

describe("submitSupportTicket", () => {
  it("accepts only after validation", async () => {
    const bad = await submitSupportTicket({
      name: "A",
      email: "bad",
      subject: "Hi",
      message: "Short",
    });
    expect(bad.ok).toBe(false);
    const ok = await submitSupportTicket({
      name: "Guest User",
      email: "guest@example.com",
      subject: "Need help with order",
      message: "Please help me understand my COD status.",
      escalateFromAi: true,
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.ticketId).toMatch(/^SUP-FIX-/);
  });
});
