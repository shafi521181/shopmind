import { Suspense } from "react";
import { getSectionEntry } from "@/cms/section-registry";
import { BlogGridSection } from "@/cms/sections/BlogGridSection";
import type { CmsArticle, CmsSection, CmsSeo, ResolvedCmsPage } from "@/types/cms";

type Props = {
  resolved: ResolvedCmsPage;
  articles?: CmsArticle[];
  className?: string;
};

function PreviewBanner({ expiresAt }: { expiresAt?: string }) {
  return (
    <div
      className="sticky top-0 z-50 w-full bg-tertiary px-margin-sm py-2 text-center font-label-md text-label-md font-semibold text-on-tertiary lg:px-margin"
      role="status"
    >
      Preview mode — unpublished draft
      {expiresAt ? ` · expires ${expiresAt}` : ""}. Not indexed.
    </div>
  );
}

function sectionStyleClasses(section: CmsSection): string {
  const style = section.style;
  if (!style || typeof style !== "object") return "";
  const classes: string[] = [];
  const bg = (style as Record<string, unknown>).background;
  if (bg === "muted") classes.push("bg-surface-container-low");
  else if (bg === "warm") classes.push("bg-warm-ivory");
  else if (bg === "dark") classes.push("bg-inverse text-white");
  const align = (style as Record<string, unknown>).alignment;
  if (align === "center") classes.push("text-center");
  else if (align === "right") classes.push("text-right");
  const spacing = (style as Record<string, unknown>).spacing;
  if (spacing === "compact") classes.push("py-2");
  else if (spacing === "relaxed") classes.push("py-6");
  return classes.join(" ");
}

export function PageRenderer({ resolved, articles = [], className }: Props) {
  const sections = resolved.sections;

  if (sections.length === 0) {
    return (
      <main className={className ?? "min-h-[calc(100vh-20rem)] w-full bg-surface"}>
        {resolved.isPreview ? <PreviewBanner /> : null}
        <div className="mx-auto max-w-[1440px] px-margin-sm py-space-xl lg:px-margin">
          <h1 className="font-headline-lg text-headline-lg text-on-surface">
            {resolved.page?.title ?? "Page"}
          </h1>
          <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
            No enabled sections for this locale/device.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main
      className={className ?? "min-h-[calc(100vh-20rem)] w-full bg-surface"}
      data-cms-source={resolved.source}
      data-cms-preview={resolved.isPreview ? "true" : "false"}
    >
      {resolved.isPreview ? <PreviewBanner /> : null}
      <div className="flex w-full flex-col">
        {sections.map((section) => {
          const wrapperClass = sectionStyleClasses(section);
          return (
            <div key={`${section.key}-${section.id ?? section.sort_order}`} className={wrapperClass || undefined}>
              <Suspense
                fallback={
                  <div className="container-shop py-10 text-sm text-muted" aria-hidden>
                    Loading section…
                  </div>
                }
              >
                <SectionSlot
                  section={section}
                  articles={articles}
                  isPreview={resolved.isPreview}
                  locale={resolved.page?.locale}
                />
              </Suspense>
            </div>
          );
        })}
      </div>
    </main>
  );
}

function SectionSlot({
  section,
  articles,
  isPreview,
  locale,
}: {
  section: CmsSection;
  articles: CmsArticle[];
  isPreview: boolean;
  locale?: string;
}) {
  const entry = getSectionEntry(section.type);
  if (entry.type === "blog_grid" || section.type === "blog_grid") {
    return (
      <BlogGridSection
        section={section}
        articles={articles}
        isPreview={isPreview}
        locale={locale}
      />
    );
  }
  const Component = entry.Component;
  return <Component section={section} isPreview={isPreview} locale={locale} />;
}

export function cmsSeoToMetadata(seo: CmsSeo | null | undefined, fallback: { title: string; description: string }) {
  const noindex = Boolean(seo?.noindex) || seo?.robots?.includes("noindex");
  const canonical = seo?.canonical_url || seo?.canonical || undefined;
  return {
    title: seo?.title || fallback.title,
    description: seo?.description || fallback.description,
    keywords: seo?.keywords || undefined,
    alternates: canonical ? { canonical } : undefined,
    robots: noindex
      ? { index: false, follow: false }
      : seo?.robots
        ? seo.robots
        : undefined,
    openGraph: {
      title: seo?.title || fallback.title,
      description: seo?.description || fallback.description,
      ...(seo?.og_image_url ? { images: [seo.og_image_url] } : {}),
      ...(seo?.open_graph ?? {}),
    },
  };
}
