import type { Metadata } from "next";
import Link from "next/link";
import { CatalogUnavailable } from "@/features/catalog/components";
import { PageBreadcrumbs } from "@/components/layout/PageBreadcrumbs";
import { Accordion } from "@/components/ui/Accordion";
import { searchKnowledgeBase } from "@/services/kb";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Published help articles from the ShopMind knowledge base.",
};

type Props = { searchParams: Promise<{ q?: string }> };

export default async function FaqPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  let articles;
  try {
    articles = await searchKnowledgeBase(query);
  } catch {
    return <CatalogUnavailable title="We couldn’t load the FAQ" />;
  }

  return (
    <>
      <PageBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Help", href: "/help" },
          { label: "FAQ" },
        ]}
      />
      <main className="container-shop max-w-3xl pb-24">
        <h1 className="typo-editorial text-[length:var(--text-headline-lg)]">FAQ</h1>
        <p className="mt-2 text-gray">
          <Link href="/help" className="font-semibold text-ai-violet">
            Back to help center
          </Link>
        </p>
        <form className="mt-6" action="/help/faq" method="get">
          <label className="sr-only" htmlFor="faq-q">
            Search help articles
          </label>
          <input
            id="faq-q"
            name="q"
            defaultValue={query}
            placeholder="Search published articles"
            className="w-full rounded-full border border-border bg-white px-4 py-3 text-[length:var(--text-body-md)]"
          />
        </form>
        <div className="mt-8">
          {articles.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border bg-white px-6 py-16 text-center text-muted">
              {query
                ? "No published articles match that search."
                : "No published FAQ articles yet."}
            </p>
          ) : (
            <Accordion
              type="multiple"
              items={articles.map((article) => ({
                id: String(article.id),
                title: article.title,
                content: article.excerpt || article.body || "",
              }))}
            />
          )}
        </div>
      </main>
    </>
  );
}
