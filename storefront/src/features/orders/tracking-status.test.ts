import { describe, expect, it } from "vitest";
import { recordedTrackingEvents, safeTrackingUrl } from "./tracking-status";

describe("live tracking status", () => {
  it("renders only recorded events for a placed order", () => {
    const events = recordedTrackingEvents({
      timeline: [{ field: "status", to: "placed", changed_at: "2026-11-20T12:00:00Z" }],
    });
    expect(events).toEqual([{ label: "status: placed", at: "2026-11-20T12:00:00Z" }]);
    expect(events.map((event) => event.label).join(" ")).not.toMatch(/shipped|delivered|packed/i);
  });

  it("does not invent a history when the API has no events", () => {
    expect(recordedTrackingEvents({ timeline: [], shipments: [] })).toEqual([]);
  });

  it("keeps a carrier link only when the URL is http(s)", () => {
    expect(safeTrackingUrl("https://carrier.example/track/1")).toBe("https://carrier.example/track/1");
    expect(safeTrackingUrl("javascript:alert(1)")).toBeNull();
    expect(safeTrackingUrl("")).toBeNull();
    expect(safeTrackingUrl(null)).toBeNull();
  });
});
