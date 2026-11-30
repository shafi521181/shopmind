import type { SectionRendererProps } from "@/cms/section-registry";
import { contentArray, contentString } from "@/cms/section-utils";
import { liveSearchProducts } from "@/services/live/catalog-api";

export async function ComparisonMatrixSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "Compare";
  let columns = contentArray<string>(content, "columns");
  let rows = contentArray<Record<string, unknown>>(content, "rows");

  if (
    (columns.length === 0 || rows.length === 0) &&
    section.data_source?.type === "product_ids"
  ) {
    const slugs = contentArray<string>(content, "product_slugs").filter((s) => typeof s === "string");
    if (slugs.length > 0) {
      const products = [];
      for (const slug of slugs.slice(0, 4)) {
        try {
          const res = await liveSearchProducts({ page: 1, pageSize: 2, q: slug, sort: "newest" });
          const match = res.items.find((p) => p.slug === slug) ?? res.items[0];
          if (match) products.push(match);
        } catch {
          /* ignore */
        }
      }
      if (products.length > 0) {
        columns = ["Attribute", ...products.map((p) => p.title)];
        const priceRow: Record<string, unknown> = { Attribute: "Price" };
        for (const p of products) {
          priceRow[p.title] = `${p.price.currency} ${p.price.amount}`;
        }
        rows = [priceRow];
      }
    }
  }

  if (columns.length === 0 || rows.length === 0) return null;

  return (
    <section className="w-full bg-surface py-10 md:py-16" data-cms-section={section.key}>
      <div className="container-shop overflow-x-auto">
        <h2 className="typo-editorial mb-6 text-[length:var(--text-headline-xl)] text-charcoal">{headline}</h2>
        <table className="min-w-full border-collapse text-left text-sm">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col} className="border-b border-border px-3 py-2 font-semibold text-charcoal">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {columns.map((col) => (
                  <td key={col} className="border-b border-border/60 px-3 py-2 text-muted">
                    {typeof row[col] === "string" || typeof row[col] === "number" ? String(row[col]) : "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
