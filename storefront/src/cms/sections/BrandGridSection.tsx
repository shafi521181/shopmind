import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { resolveBrandsForSection } from "@/cms/commerce-data";
import { contentString } from "@/cms/section-utils";
import { EmptyState } from "@/components/ui/EmptyState";

export async function BrandGridSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "Brands Worth Exploring";
  const brands = await resolveBrandsForSection(section);

  return (
    <section
      className="w-full bg-surface-container-low py-10 md:py-16"
      data-cms-section={section.key}
      aria-labelledby={`cms-brands-${section.key}`}
    >
      <div className="container-shop">
        <h2
          id={`cms-brands-${section.key}`}
          className="typo-editorial mb-8 text-[length:var(--text-headline-xl)] text-charcoal"
        >
          {headline}
        </h2>
        {brands.length === 0 ? (
          <EmptyState title="Brands unavailable" description="Brand directory will appear when catalog brands are published." />
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {brands.slice(0, 12).map((brand) => (
              <li key={brand.id}>
                <Link
                  href={`/brands/${brand.slug}`}
                  className="flex min-h-24 items-center justify-center rounded-xl border border-border bg-white px-3 text-center text-[length:var(--text-label-md)] font-semibold text-charcoal transition hover:border-primary/40 hover:shadow-[var(--shadow-soft)]"
                >
                  {brand.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
