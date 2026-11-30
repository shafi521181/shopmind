import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { resolveProductsForSection } from "@/cms/commerce-data";
import { asCta, contentString } from "@/cms/section-utils";
import { CmsProductCards } from "@/cms/sections/CmsProductCards";

export async function ProductRailSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "Featured picks";
  const subtitle = contentString(content, "subtitle") || contentString(content, "description");
  const cta = asCta(content.cta);
  const layout = section.layout_variant === "carousel" ? "carousel" : "grid";
  const source = typeof section.data_source?.type === "string" ? section.data_source.type : "";
  const products = await resolveProductsForSection(section);
  const emptyTitle =
    source === "best_sellers" || source === "trending"
      ? "No best-seller ranking yet"
      : "No products available";
  const emptyDescription =
    source === "best_sellers" || source === "trending"
      ? "Sales ranking is not available. This section stays empty instead of showing another collection."
      : undefined;

  return (
    <section
      className="w-full bg-surface py-10 md:py-16"
      data-cms-section={section.key}
      data-layout={layout}
      aria-labelledby={`cms-rail-${section.key}`}
    >
      <div className="container-shop">
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <h2
              id={`cms-rail-${section.key}`}
              className="typo-editorial text-[length:var(--text-headline-xl)] text-charcoal"
            >
              {headline}
            </h2>
            {subtitle ? (
              <p className="mt-2 max-w-2xl text-[length:var(--text-body-md)] text-muted">{subtitle}</p>
            ) : null}
          </div>
          {cta?.href && cta.label && source !== "best_sellers" && source !== "trending" ? (
            <Link
              href={cta.href}
              className="shrink-0 rounded-full bg-inverse px-4 py-2 text-[length:var(--text-label-md)] font-semibold text-white"
            >
              {cta.label}
            </Link>
          ) : null}
        </div>
        <CmsProductCards
          products={products}
          layout={layout}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
        />
      </div>
    </section>
  );
}
