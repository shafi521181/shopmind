import { describe, expect, it } from "vitest";
import { hasPublishedCmsHomepage, mapCmsHomepageToPayload } from "./homepage-cms-map";
import type { CmsSection } from "@/types/cms";

const emptyCatalog = {
  featuredProducts: [],
  newArrivalProducts: [],
  saleCampaignCards: [],
  vaultProducts: [],
  vaultDeals: null,
  brands: [],
  categories: [],
  journalArticles: [],
};

describe("homepage-cms-map", () => {
  it("rejects unpublished / empty homepage payloads", () => {
    expect(hasPublishedCmsHomepage(null)).toBe(false);
    expect(hasPublishedCmsHomepage({ page: null, sections: [] })).toBe(false);
    expect(
      hasPublishedCmsHomepage({
        page: { status: "draft" },
        sections: [{ key: "a", type: "hero_slider" } as CmsSection],
      }),
    ).toBe(false);
    expect(
      hasPublishedCmsHomepage({
        page: { status: "published" },
        sections: [{ key: "a", type: "hero_slider" } as CmsSection],
      }),
    ).toBe(true);
  });

  it("orders enabled sections and drops disabled / unsafe hrefs", () => {
    const sections: CmsSection[] = [
      {
        key: "promo",
        type: "promo_banner",
        sort_order: 2,
        is_enabled: true,
        content: {
          items: [
            {
              id: "1",
              title: "Safe",
              href: "/deals",
              layout: "dominant",
              ctaLabel: "Go",
            },
            {
              id: "2",
              title: "Bad",
              href: "javascript:alert(1)",
              layout: "supporting",
              ctaLabel: "Nope",
            },
          ],
        },
      },
      {
        key: "off",
        type: "testimonials",
        sort_order: 0,
        is_enabled: false,
        content: { items: [{ quote: "Hidden", name: "X" }] },
      },
      {
        key: "trust",
        type: "trust_strip",
        sort_order: 1,
        is_enabled: true,
        visibility: { desktop: true, mobile: false },
        content: { items: [{ title: "Secure checkout" }] },
      },
    ];

    const payload = mapCmsHomepageToPayload(sections, emptyCatalog);
    expect(payload.testimonials).toEqual([]);
    expect(payload.trustPoints.map((t) => t.title)).toEqual(["Secure checkout"]);
    expect(payload.promoBanners).toHaveLength(2);
    expect(payload.promoBanners[0]?.href).toBe("/deals");
    expect(payload.promoBanners[1]?.href).toBe("/deals");
  });

  it("maps hero_slider slides with images into homepage hero payload", () => {
    const sections: CmsSection[] = [
      {
        key: "hero",
        type: "hero_slider",
        sort_order: 0,
        is_enabled: true,
        content: {
          eyebrow: "Season edit",
          headline: "First slide.",
          autoplay: true,
          interval_ms: 5000,
          slides: [
            {
              headline: "Silk season.",
              body: "Handloom picks.",
              imageUrl: "/storage/cms/hero-1.jpg",
              imageAlt: "Silk hero",
              cta: { label: "Shop silks", href: "/categories/fashion-silks" },
            },
            {
              headline: "Quiet home.",
              body: "Living essentials.",
              imageUrl: "/storage/cms/hero-2.jpg",
              imageAlt: "Home hero",
              cta: { label: "Shop home", href: "/categories/home-living" },
            },
            {
              headline: "Missing image is skipped",
              body: "No media",
              imageUrl: "",
            },
          ],
        },
      },
    ];

    const payload = mapCmsHomepageToPayload(sections, emptyCatalog);
    expect(payload.hero.slides).toHaveLength(2);
    expect(payload.hero.autoplay).toBe(true);
    expect(payload.hero.intervalMs).toBe(5000);
    expect(payload.hero.slides?.[0]?.imageAlt).toBe("Silk hero");
    expect(payload.hero.slides?.[0]?.titleEmphasis).toBe("");
    expect(payload.hero.slides?.[1]?.primaryCta?.href).toBe("/categories/home-living");
    expect(payload.hero.imageUrl).toContain("hero-1.jpg");
  });

  it("defaults autoplay on when hero has multiple slides", () => {
    const sections: CmsSection[] = [
      {
        key: "hero",
        type: "hero_slider",
        sort_order: 0,
        is_enabled: true,
        content: {
          slides: [
            { headline: "One", imageUrl: "/storage/a.jpg" },
            { headline: "Two", imageUrl: "/storage/b.jpg" },
          ],
        },
      },
    ];
    const payload = mapCmsHomepageToPayload(sections, emptyCatalog);
    expect(payload.hero.autoplay).toBe(true);
    expect(payload.hero.slides).toHaveLength(2);
  });
});
