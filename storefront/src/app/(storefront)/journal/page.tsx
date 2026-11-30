import type { Metadata } from "next";
import Link from "next/link";
import { CmsPageBridge } from "@/cms/CmsPageBridge";
import { cmsSeoToMetadata } from "@/cms/PageRenderer";
import { CatalogUnavailable } from "@/features/catalog/components";
import { resolvePublishedCmsPage } from "@/services/cms-page";
import { liveCmsArticles } from "@/services/live/cms-api";
import type { CmsArticle } from "@/types/cms";
import { env } from "@/config/env";

const fallbackMeta = {
  title: "The Journal",
  description: "Published ShopMind articles.",
};

export async function generateMetadata(): Promise<Metadata> {
  const resolved = await resolvePublishedCmsPage("journal", { locale: "en" });
  if (resolved.source === "cms" && resolved.seo) {
    return cmsSeoToMetadata(resolved.seo, fallbackMeta);
  }
  return fallbackMeta;
}

function articleImage(path?: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("/")) return path;
  return `${env.apiOrigin}/storage/${path}`;
}

function JournalIndex({ articles }: { articles: CmsArticle[] }) {
  return (
    <main className="mx-auto w-full max-w-[1440px] px-margin-sm py-space-xl lg:px-margin">
      <p className="font-label-sm text-label-sm font-bold uppercase tracking-widest text-primary">Journal</p>
      <h1 className="typo-editorial mt-2 text-[length:var(--text-headline-xl)] text-charcoal">The Journal</h1>
      <p className="mt-2 max-w-2xl text-[length:var(--text-body-md)] text-muted">
        Published articles from the CMS. Empty means nothing is published yet.
      </p>
      {articles.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-border bg-white px-6 py-16 text-center text-muted">
          No published articles yet.
        </p>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {articles.map((article) => {
            const img = articleImage(article.hero_image_path);
            return (
              <article key={article.id} className="overflow-hidden rounded-2xl bg-white shadow-[var(--shadow-soft)]">
                {img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={img} alt={article.title} className="aspect-[16/10] w-full object-cover" />
                ) : (
                  <div className="aspect-[16/10] bg-surface-container" aria-hidden />
                )}
                <div className="space-y-2 p-5">
                  <h2 className="typo-editorial text-[length:var(--text-headline-sm)] text-charcoal">
                    <Link href={`/journal/${article.slug}`} className="hover:text-primary">
                      {article.title}
                    </Link>
                  </h2>
                  {article.excerpt ? (
                    <p className="line-clamp-3 text-[length:var(--text-body-md)] text-muted">{article.excerpt}</p>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

function unwrapArticles(payload: { data?: CmsArticle[] } | CmsArticle[]): CmsArticle[] {
  const rows = Array.isArray(payload) ? payload : payload.data ?? [];
  return rows.filter((article) => !article.status || article.status === "published");
}

export default async function JournalPage() {
  let articles: CmsArticle[] = [];
  try {
    const res = await liveCmsArticles("en");
    articles = unwrapArticles(res.data);
  } catch {
    return <CatalogUnavailable title="We couldn’t load the journal" />;
  }

  return (
    <CmsPageBridge slug="journal" loadArticles fallback={<JournalIndex articles={articles} />} />
  );
}
