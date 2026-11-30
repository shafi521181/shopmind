import type { JournalArticle } from "@/types/content";

export const fixtureArticles: JournalArticle[] = [
  {
    id: "art-1",
    slug: "choosing-commute-headphones",
    title: "Choosing commute headphones in Dhaka",
    excerpt: "A buying guide grounded in catalog attributes — not invented lab scores.",
    body: [
      "Start with verified catalog attributes: connectivity, noise cancelling flags, and price.",
      "Compare two or three shortlisted models side-by-side, then confirm stock on the product page.",
      "ShopMind AI can help narrow options, but it does not replace product data or warranty terms.",
    ],
    publishedAt: "2026-11-05T00:00:00.000Z",
    category: "buying-guide",
    coverImage: "/placeholders/product.svg",
    coverAlt: "Headphones on a desk",
    relatedProductIds: ["p4", "p12", "p3"],
    seoDescription:
      "Buying guide for commute headphones using ShopMind catalog attributes.",
  },
  {
    id: "art-2",
    slug: "festive-jamdani-care",
    title: "Caring for festive jamdani",
    excerpt: "Editorial notes for silk and jamdani pieces from fixture catalog stories.",
    body: [
      "Follow care guidance published with each product when available.",
      "This journal piece is editorial — it does not invent washing or warranty instructions.",
    ],
    publishedAt: "2026-10-20T00:00:00.000Z",
    category: "journal",
    coverImage: "/placeholders/category.svg",
    coverAlt: "Textile detail",
    relatedProductIds: ["p1", "p2"],
    seoDescription: "Editorial care notes for jamdani and silk pieces.",
  },
  {
    id: "art-3",
    slug: "home-rituals-stoneware",
    title: "Home rituals with stoneware",
    excerpt: "A short guide to everyday objects for the table.",
    body: [
      "Browse Home & Artisanal Living for material-tagged pieces.",
      "Use filters for stoneware, teak, or brass when comparing options.",
    ],
    publishedAt: "2026-09-12T00:00:00.000Z",
    category: "buying-guide",
    coverImage: "/placeholders/product.svg",
    coverAlt: "Stoneware pour-over",
    relatedProductIds: ["p6", "p7", "p8"],
    seoDescription: "Buying guide for home stoneware and related materials.",
  },
];
