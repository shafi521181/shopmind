import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { resolveActiveCampaigns, resolveProductsForSection } from "@/cms/commerce-data";
import { asCta, contentString } from "@/cms/section-utils";
import { EmptyState } from "@/components/ui/EmptyState";
import { CmsProductCards } from "@/cms/sections/CmsProductCards";

export async function FlashDealsSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "Limited-Time Finds";
  const cta = asCta(content.cta) ?? { label: "View deals", href: "/deals" };
  const [campaigns, saleProducts] = await Promise.all([
    resolveActiveCampaigns(true),
    resolveProductsForSection({
      ...section,
      data_source: { ...(section.data_source ?? {}), type: "active_deals" },
    }),
  ]);

  return (
    <section className="w-full bg-surface py-10 md:py-16" data-cms-section={section.key}>
      <div className="container-shop">
        <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <h2 className="typo-editorial text-[length:var(--text-headline-xl)] text-charcoal">{headline}</h2>
          {cta.href && cta.label ? (
            <Link href={cta.href} className="text-sm font-semibold text-primary">
              {cta.label}
            </Link>
          ) : null}
        </div>
        {campaigns.length > 0 ? (
          <ul className="mb-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {campaigns.map((c) => (
              <li key={c.id} className="rounded-2xl border border-border bg-white p-5 shadow-[var(--shadow-soft)]">
                <h3 className="font-semibold text-charcoal">{c.meta?.headline || c.name}</h3>
                {c.ends_at ? (
                  <p className="mt-2 text-sm text-muted">
                    Ends {new Date(c.ends_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                ) : null}
                <Link
                  href={c.meta?.cta_href || "/deals"}
                  className="mt-4 inline-block text-sm font-semibold text-primary"
                >
                  {c.meta?.cta_label || "Shop deal"}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        {saleProducts.length === 0 && campaigns.length === 0 ? (
          <EmptyState
            title="No active offers"
            description="Deals appear when a product has a real compare-at price or a published campaign. Nothing is invented here."
          />
        ) : (
          <CmsProductCards
            products={saleProducts}
            emptyTitle="No sale-priced products"
            emptyDescription="Campaigns are listed above. Products appear here only when the catalog marks a compare-at price."
          />
        )}
      </div>
    </section>
  );
}
