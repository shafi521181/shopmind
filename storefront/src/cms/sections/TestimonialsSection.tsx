import type { SectionRendererProps } from "@/cms/section-registry";
import { contentArray, contentString } from "@/cms/section-utils";

type Testimonial = { quote?: string; name?: string; role?: string };

export function TestimonialsSection({ section, isPreview = false }: SectionRendererProps) {
  const content = section.content ?? {};
  const variant = section.layout_variant ?? "grid";
  const headline = contentString(content, "headline") || "Loved by Our Customers";
  const source = typeof section.data_source?.type === "string" ? section.data_source.type : "";
  // Published pages only show quotes that come from a reviews source.
  // Preview still renders CMS copy so editors can see the section.
  if (!isPreview && source !== "product_reviews") return null;

  const items = contentArray<Testimonial>(content, "items");

  if (items.length === 0) return null;

  return (
    <section
      className="w-full bg-surface py-10 md:py-16"
      data-cms-section={section.key}
      data-layout={variant}
    >
      <div className="container-shop">
        <h2 className="typo-editorial mb-8 text-[length:var(--text-headline-xl)] text-charcoal">{headline}</h2>
        <div
          className={
            variant === "carousel"
              ? "flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory"
              : "grid gap-6 md:grid-cols-3"
          }
        >
          {items.map((item, i) => (
            <blockquote
              key={i}
              className={`rounded-2xl bg-surface-container p-6 ${
                variant === "carousel" ? "min-w-[280px] max-w-sm shrink-0 snap-start" : ""
              }`}
            >
              <p className="text-[length:var(--text-body-md)] text-charcoal">“{item.quote}”</p>
              <footer className="mt-4 text-sm text-muted">
                <cite className="not-italic font-semibold text-charcoal">{item.name}</cite>
                {item.role ? ` · ${item.role}` : null}
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
