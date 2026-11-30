import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CmsArticleBody } from "@/cms/CmsArticleBody";
import { resolveCmsArticle } from "@/services/cms-page";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await resolveCmsArticle(slug, "en");
  if (article) {
    const a = article as typeof article & {
      canonical_url?: string | null;
      og_image_path?: string | null;
      noindex?: boolean;
    };
    const img = a.og_image_path || article.hero_image_path || undefined;
    return {
      title: article.seo_title || article.title,
      description: article.seo_description || article.excerpt || undefined,
      alternates: a.canonical_url ? { canonical: a.canonical_url } : undefined,
      robots: article.status !== "published" || a.noindex ? { index: false, follow: false } : undefined,
      openGraph: img ? { images: [img] } : undefined,
    };
  }
  return {
    title: "Journal article",
    description: "ShopMind AI journal — curated stories and buying guides.",
  };
}

/**
 * Published CMS article with body → safe CmsArticleBody.
 * Missing/unpublished → DesignView fixture shell (never pretends fixture is CMS).
 */
export default async function JournalArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await resolveCmsArticle(slug, "en");

  if (!article) {
    notFound();
  }

  if (article.status !== "published") {
    notFound();
  }

  if (article.body && article.body.trim().length > 0) {
    return <CmsArticleBody article={article} />;
  }

  return (
    <main className="container-shop max-w-3xl py-16" data-cms-article={article.slug} data-cms-article-id={article.id}>
      <p className="text-[length:var(--text-label-sm)] font-semibold uppercase tracking-wider text-primary">Journal</p>
      <h1 className="typo-editorial mt-2 text-[length:var(--text-headline-xl)] text-charcoal">{article.title}</h1>
      {article.excerpt ? (
        <p className="mt-2 text-[length:var(--text-body-md)] text-muted">{article.excerpt}</p>
      ) : null}
      <p className="mt-8 text-muted">This article has no published body yet.</p>
    </main>
  );
}
