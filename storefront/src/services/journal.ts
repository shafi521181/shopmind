import { fixtureArticles } from "@/data/fixtures/journal";
import { getProductsByIds } from "@/services/catalog";
import type { JournalArticle } from "@/types/content";

export function listArticles(): JournalArticle[] {
  return [...fixtureArticles].sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
  );
}

export function getArticleBySlug(slug: string): JournalArticle | null {
  return fixtureArticles.find((a) => a.slug === slug) ?? null;
}

export async function getRelatedProductsForArticle(article: JournalArticle) {
  return getProductsByIds(article.relatedProductIds ?? []);
}
