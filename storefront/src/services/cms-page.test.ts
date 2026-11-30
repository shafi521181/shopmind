import { describe, expect, it, vi, beforeEach } from "vitest";
import { filterPublicSections } from "@/cms/section-utils";
import type { CmsSection } from "@/types/cms";

vi.mock("@/services/live/cms-api", () => ({
  liveCmsPage: vi.fn(),
  liveCmsPreview: vi.fn(),
  liveCmsArticles: vi.fn(),
  liveCmsArticle: vi.fn(),
}));

vi.mock("@/lib/integration-mode", async () => {
  const actual = await vi.importActual<typeof import("@/lib/integration-mode")>("@/lib/integration-mode");
  return {
    ...actual,
    withLiveFallback: async <T>(live: () => Promise<T>, fallback: () => Promise<T> | T) => {
      try {
        return { value: await live(), source: "api" as const };
      } catch {
        return { value: await fallback(), source: "fixture" as const };
      }
    },
  };
});

import { liveCmsPage } from "@/services/live/cms-api";
import { resolvePublishedCmsPage } from "@/services/cms-page";

describe("resolvePublishedCmsPage", () => {
  beforeEach(() => {
    vi.mocked(liveCmsPage).mockReset();
  });

  it("returns cms source with filtered sections when published", async () => {
    vi.mocked(liveCmsPage).mockResolvedValue({
      data: {
        page: {
          id: 1,
          title: "About",
          slug: "about",
          locale: "en",
          status: "published",
        },
        sections: [
          { key: "hero", type: "editorial_hero", sort_order: 1, is_enabled: true, content: {} },
          { key: "hidden", type: "trust_strip", sort_order: 0, is_enabled: false, content: {} },
        ] as CmsSection[],
        seo: { title: "About SEO" },
      },
    } as never);

    const resolved = await resolvePublishedCmsPage("about");
    expect(resolved.source).toBe("cms");
    expect(resolved.sections.map((s) => s.key)).toEqual(["hero"]);
    expect(resolved.seo?.title).toBe("About SEO");
  });

  it("returns empty cms payload when page is unpublished (404)", async () => {
    const { ApiError } = await import("@/lib/api-client");
    vi.mocked(liveCmsPage).mockRejectedValue(new ApiError("Page not found.", 404, {}, "cms_page_not_found"));
    const resolved = await resolvePublishedCmsPage("about");
    expect(resolved.source).toBe("cms");
    expect(resolved.page).toBeNull();
    expect(resolved.sections).toEqual([]);
  });
});

describe("filterPublicSections integration expectation", () => {
  it("matches resolver ordering contract", () => {
    const sections = filterPublicSections([
      { key: "b", type: "rich_text", sort_order: 2, is_enabled: true },
      { key: "a", type: "rich_text", sort_order: 0, is_enabled: true },
    ]);
    expect(sections.map((s) => s.key)).toEqual(["a", "b"]);
  });
});
