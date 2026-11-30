import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { contentArray, contentString } from "@/cms/section-utils";
import { env } from "@/config/env";
import type { CmsArticle } from "@/types/cms";

function articleImage(path?: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("/")) {
    return path;
  }
  return `${env.apiOrigin}/storage/${path}`;
}

export function BlogGridSection({
  section,
  articles = [],
}: SectionRendererProps & { articles?: CmsArticle[] }) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "Latest from the journal";
  const limit = typeof content.limit === "number" ? content.limit : 6;
  const manualSlugs = contentArray<string>(content, "article_slugs").filter((s) => typeof s === "string");
  const filtered =
    manualSlugs.length > 0
      ? articles.filter((a) => manualSlugs.includes(a.slug))
      : articles;
  const rows = filtered.slice(0, limit);
  const variant = section.layout_variant ?? "three_up";
  const cols = variant === "two_up" ? "md:grid-cols-2" : "md:grid-cols-3";

  return (
    <section
      className="w-full px-margin-sm py-space-xl lg:px-margin"
      data-cms-section={section.key}
      data-layout={variant}
    >
      <div className="mx-auto max-w-[1440px] space-y-space-lg">
        <h2 className="font-headline-lg text-headline-lg text-on-surface">{headline}</h2>
        {rows.length === 0 ? (
          <p className="font-body-md text-body-md text-on-surface-variant">
            No published articles yet.
          </p>
        ) : (
          <div className={`grid grid-cols-1 gap-space-lg ${cols}`}>
            {rows.map((article) => {
              const img = articleImage(article.hero_image_path);
              return (
                <article
                  key={article.id}
                  className="flex flex-col overflow-hidden rounded-xl bg-surface-container-lowest shadow-sm"
                >
                  {img ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={img}
                      alt={article.title}
                      className="aspect-[16/10] w-full object-cover"
                    />
                  ) : (
                    <div className="aspect-[16/10] bg-surface-container" aria-hidden />
                  )}
                  <div className="flex flex-1 flex-col gap-2 p-space-md">
                    <h3 className="font-headline-md text-headline-md text-on-surface">
                      <Link href={`/journal/${article.slug}`} className="hover:text-primary">
                        {article.title}
                      </Link>
                    </h3>
                    {article.excerpt ? (
                      <p className="font-body-md text-body-md text-on-surface-variant line-clamp-3">
                        {article.excerpt}
                      </p>
                    ) : null}
                    <Link
                      href={`/journal/${article.slug}`}
                      className="mt-auto font-label-md text-label-md font-semibold text-primary"
                    >
                      Read article
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
