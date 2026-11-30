import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { resolveBrandsForSection } from "@/cms/commerce-data";
import { contentArray, contentString } from "@/cms/section-utils";

type SpotlightItem = { title?: string; body?: string; href?: string; brand_slug?: string };

export async function BrandSpotlightSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "Brand spotlight";
  const items = contentArray<SpotlightItem>(content, "items");
  const brands = items.length === 0 ? await resolveBrandsForSection(section) : [];

  const cards =
    items.length > 0
      ? items
      : brands.slice(0, 3).map((b) => ({
          title: b.name,
          body: b.description ?? undefined,
          href: `/brands/${b.slug}`,
          brand_slug: b.slug,
        }));

  return (
    <section className="w-full bg-surface py-10 md:py-16" data-cms-section={section.key}>
      <div className="container-shop">
        <h2 className="typo-editorial mb-8 text-[length:var(--text-headline-xl)] text-charcoal">{headline}</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {cards.map((card, i) => (
            <article key={`${card.brand_slug ?? card.title}-${i}`} className="rounded-2xl bg-surface-container p-6">
              <h3 className="text-lg font-semibold text-charcoal">{card.title}</h3>
              {card.body ? <p className="mt-2 text-sm text-muted">{card.body}</p> : null}
              {card.href ? (
                <Link href={card.href} className="mt-4 inline-block text-sm font-semibold text-primary">
                  Explore
                </Link>
              ) : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
