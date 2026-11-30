import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { PageRenderer, cmsSeoToMetadata } from "@/cms/PageRenderer";
import type { ResolvedCmsPage } from "@/types/cms";

describe("PageRenderer", () => {
  it("renders sections in order and skips disabled (pre-filtered)", () => {
    const resolved: ResolvedCmsPage = {
      source: "cms",
      isPreview: false,
      page: {
        id: 1,
        title: "About",
        slug: "about",
        locale: "en",
        status: "published",
      },
      seo: { title: "About SEO", description: "Desc" },
      sections: [
        {
          key: "hero",
          type: "editorial_hero",
          sort_order: 0,
          content: { headline: "Hello CMS Hero", eyebrow: "About" },
          layout_variant: "centered",
        },
        {
          key: "trust",
          type: "trust_strip",
          sort_order: 1,
          content: { items: [{ title: "Secure checkout" }] },
        },
      ],
    };

    render(<PageRenderer resolved={resolved} />);
    expect(screen.getByText("Hello CMS Hero")).toBeInTheDocument();
    expect(screen.getByText("Secure checkout")).toBeInTheDocument();
    expect(document.querySelector('[data-cms-source="cms"]')).toBeTruthy();
  });

  it("shows preview banner and renders editorial sections in preview", () => {
    const resolved: ResolvedCmsPage = {
      source: "preview",
      isPreview: true,
      page: { id: 2, title: "Draft", slug: "about", locale: "en", status: "draft" },
      seo: { noindex: true, robots: "noindex,nofollow" },
      sections: [
        {
          key: "quotes",
          type: "testimonials",
          content: {
            headline: "Preview quotes",
            items: [{ quote: "Great store", name: "Asha" }],
          },
        },
      ],
    };

    render(<PageRenderer resolved={resolved} />);
    expect(screen.getByText(/Preview mode/i)).toBeInTheDocument();
    expect(screen.getByText(/Preview quotes/i)).toBeInTheDocument();
    expect(screen.getByText(/Great store/i)).toBeInTheDocument();
  });

  it("maps SEO metadata with noindex for drafts", () => {
    const meta = cmsSeoToMetadata(
      { title: "T", description: "D", noindex: true },
      { title: "F", description: "FD" },
    );
    expect(meta.title).toBe("T");
    expect(meta.robots).toEqual({ index: false, follow: false });
  });
});
