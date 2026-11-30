import { describe, expect, it } from "vitest";
import {
  asCta,
  filterPublicSections,
  isSectionEnabled,
  isVisibleOnDevice,
  safeCmsHref,
} from "@/cms/section-utils";
import {
  canonicalizeSectionType,
  getSectionEntry,
  listSectionRegistryStatus,
} from "@/cms/section-registry";
import type { CmsSection } from "@/types/cms";

function section(partial: Partial<CmsSection> & Pick<CmsSection, "key" | "type">): CmsSection {
  return {
    sort_order: 0,
    is_enabled: true,
    content: {},
    ...partial,
  };
}

describe("filterPublicSections", () => {
  it("orders by sort_order and drops disabled", () => {
    const sections = [
      section({ key: "b", type: "rich_text", sort_order: 2 }),
      section({ key: "a", type: "rich_text", sort_order: 0 }),
      section({ key: "c", type: "rich_text", sort_order: 1, is_enabled: false }),
    ];
    expect(filterPublicSections(sections).map((s) => s.key)).toEqual(["a", "b"]);
  });

  it("respects mobile visibility", () => {
    const sections = [
      section({
        key: "desktop-only",
        type: "trust_strip",
        visibility: { desktop: true, mobile: false },
      }),
      section({
        key: "both",
        type: "trust_strip",
        visibility: { desktop: true, mobile: true },
        sort_order: 1,
      }),
    ];
    expect(filterPublicSections(sections, "mobile").map((s) => s.key)).toEqual(["both"]);
    expect(filterPublicSections(sections, "desktop").map((s) => s.key)).toEqual([
      "desktop-only",
      "both",
    ]);
  });
});

describe("visibility helpers", () => {
  it("defaults to visible when visibility missing", () => {
    expect(isVisibleOnDevice(null, "mobile")).toBe(true);
    expect(isSectionEnabled(section({ key: "x", type: "rich_text" }))).toBe(true);
  });
});

describe("safe CMS hrefs", () => {
  it("blocks javascript and data URLs", () => {
    expect(safeCmsHref("javascript:alert(1)", "/shop")).toBe("/shop");
    expect(safeCmsHref("data:text/html,x", "/shop")).toBe("/shop");
    expect(safeCmsHref("/deals")).toBe("/deals");
    expect(safeCmsHref("https://example.com/a")).toBe("https://example.com/a");
    expect(asCta({ label: "x", href: "javascript:evil" })?.href).toBeUndefined();
    expect(asCta({ label: "x", href: "/ai" })?.href).toBe("/ai");
  });
});

describe("frontend section registry", () => {
  it("canonicalizes aliases and marks deferred types", () => {
    expect(canonicalizeSectionType("faq")).toBe("faq_accordion");
    expect(canonicalizeSectionType("featured_products")).toBe("product_rail");
    expect(getSectionEntry("faq_accordion").status).toBe("implemented");
    expect(getSectionEntry("product_rail").status).toBe("implemented");
    expect(getSectionEntry("corporate_rfq_form").status).toBe("implemented");
    const statuses = listSectionRegistryStatus();
    expect(statuses.every((s) => s.status === "implemented")).toBe(true);
    expect(statuses.filter((s) => s.status === "implemented").length).toBe(31);
  });
});
