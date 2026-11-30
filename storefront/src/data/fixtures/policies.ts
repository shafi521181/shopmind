import type { PolicyDocument } from "@/types/content";

export const fixturePolicies: PolicyDocument[] = [
  {
    slug: "shipping",
    title: "Shipping policy",
    version: "2026.11.1",
    publishedAt: "2026-11-01T00:00:00.000Z",
    summary: "How ShopMind ships within Bangladesh — fixture CMS copy.",
    sections: [
      {
        id: "s1",
        heading: "Delivery areas",
        paragraphs: [
          "We ship across Bangladesh where carriers are available. Exact ETAs are confirmed at checkout from shipping methods.",
        ],
      },
      {
        id: "s2",
        heading: "Fees",
        paragraphs: [
          "Shipping fees follow the selected method. Promotional free-shipping thresholds are campaign-driven when published.",
        ],
      },
    ],
  },
  {
    slug: "returns",
    title: "Returns & refunds",
    version: "2026.11.1",
    publishedAt: "2026-11-01T00:00:00.000Z",
    summary: "Return windows and refund handling — fixture policy document.",
    sections: [
      {
        id: "r1",
        heading: "Eligibility",
        paragraphs: [
          "Eligible items may be returned within the published window if unused and in original condition, unless marked final sale.",
        ],
      },
      {
        id: "r2",
        heading: "Refunds",
        paragraphs: [
          "Refunds follow the original payment method when the return is accepted. COD refunds may use an alternate verified payout path.",
        ],
      },
    ],
  },
  {
    slug: "refunds",
    title: "Refunds",
    version: "2026.11.1",
    publishedAt: "2026-11-01T00:00:00.000Z",
    summary: "Dedicated refund timeline notes.",
    sections: [
      {
        id: "rf1",
        heading: "Processing time",
        paragraphs: [
          "After a return is accepted, refund timing depends on payment rails. We do not invent bank processing times.",
        ],
      },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy policy",
    version: "2026.11.1",
    publishedAt: "2026-11-01T00:00:00.000Z",
    summary: "How we handle personal data — publishing-ready fixture.",
    sections: [
      {
        id: "p1",
        heading: "Data we collect",
        paragraphs: [
          "Account, order, and support data needed to fulfill purchases and help requests.",
        ],
      },
      {
        id: "p2",
        heading: "Your choices",
        paragraphs: [
          "Marketing preferences and recently-viewed consent are controlled in your account when signed in.",
        ],
      },
    ],
  },
  {
    slug: "terms",
    title: "Terms of use",
    version: "2026.11.1",
    publishedAt: "2026-11-01T00:00:00.000Z",
    summary: "Storefront terms — fixture CMS document.",
    sections: [
      {
        id: "t1",
        heading: "Using ShopMind",
        paragraphs: [
          "You agree to provide accurate checkout information and not misuse the storefront or AI assistants.",
        ],
      },
    ],
  },
];
