import { cmsBodyToSafeHtml } from "@/lib/safe-html";
import type { CmsArticle } from "@/types/cms";
import { env } from "@/config/env";

function heroSrc(path?: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("http") || path.startsWith("/")) return path;
  return `${env.apiOrigin}/storage/${path}`;
}

/**
 * Safe published CMS article body — preserves Journal typography tokens.
 * Does not execute scripts; unpublished callers must not render this.
 */
export function CmsArticleBody({ article }: { article: CmsArticle }) {
  const html = cmsBodyToSafeHtml(article.body ?? "");
  const hero = heroSrc(article.hero_image_path);

  return (
    <article className="w-full bg-surface" data-cms-article-body={article.slug}>
      <header className="border-b border-border bg-surface-container-low px-margin-sm py-10 lg:px-margin">
        <div className="container-shop max-w-3xl">
          <p className="text-[length:var(--text-label-sm)] font-semibold uppercase tracking-wider text-primary">
            Journal
          </p>
          <h1 className="typo-editorial mt-2 text-[length:var(--text-headline-xl)] text-charcoal">
            {article.title}
          </h1>
          {article.excerpt ? (
            <p className="mt-3 text-[length:var(--text-body-md)] text-muted">{article.excerpt}</p>
          ) : null}
          {article.published_at ? (
            <p className="mt-4 text-[length:var(--text-label-md)] text-outline">
              {new Date(article.published_at).toLocaleDateString(undefined, {
                dateStyle: "long",
              })}
            </p>
          ) : null}
        </div>
      </header>

      {hero ? (
        <div className="container-shop py-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={hero}
            alt={article.title}
            className="mx-auto max-h-[480px] w-full max-w-4xl rounded-2xl object-cover"
          />
        </div>
      ) : null}

      <div className="container-shop max-w-3xl py-10">
        {html ? (
          <div
            className="prose prose-neutral max-w-none font-body-md text-body-md text-on-surface [&_a]:text-primary [&_h2]:typo-editorial [&_h2]:text-headline-md [&_h3]:text-headline-sm"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <p className="text-muted">This article has no published body yet.</p>
        )}
      </div>
    </article>
  );
}
