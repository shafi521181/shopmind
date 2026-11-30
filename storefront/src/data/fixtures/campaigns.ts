import type { Campaign } from "@/types/content";

/** Fixture campaigns — expiry derived from endsAt, never invented live inventory. */
export const fixtureCampaigns: Campaign[] = [
  {
    id: "camp-audio",
    slug: "audio-essentials",
    title: "Audio essentials",
    summary: "Selected Fixture Audio headphones and earbuds.",
    discountLabel: "Up to ৳2,000 off (fixture)",
    startsAt: "2026-11-01T00:00:00.000Z",
    endsAt: "2026-12-31T23:59:59.000Z",
    status: "active",
    productIds: ["p4", "p12", "p3"],
    terms: "Fixture promotion — not a live marketplace claim.",
  },
  {
    id: "camp-festive",
    slug: "festive-silks",
    title: "Festive silks",
    summary: "Jamdani and silk sets tagged festive in catalog.",
    discountLabel: "Festive edit (fixture)",
    startsAt: "2026-10-15T00:00:00.000Z",
    endsAt: "2026-11-30T23:59:59.000Z",
    status: "active",
    productIds: ["p1", "p11"],
    terms: "Discount labels are campaign copy from fixtures.",
  },
  {
    id: "camp-expired",
    slug: "monsoon-home",
    title: "Monsoon home edit",
    summary: "This campaign has ended.",
    discountLabel: "Ended",
    startsAt: "2026-06-01T00:00:00.000Z",
    endsAt: "2026-08-31T23:59:59.000Z",
    status: "expired",
    productIds: ["p6", "p8"],
    terms: "Expired campaigns remain visible as historical fixtures.",
  },
];

export function resolveCampaignStatus(campaign: Campaign, now = Date.now()): Campaign["status"] {
  const start = Date.parse(campaign.startsAt);
  const end = Date.parse(campaign.endsAt);
  if (now > end) return "expired";
  if (now < start) return "scheduled";
  return "active";
}
