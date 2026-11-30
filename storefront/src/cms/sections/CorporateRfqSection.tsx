import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { asCta, contentString } from "@/cms/section-utils";

/**
 * Corporate RFQ presentation — submissions go through /corporate → CMS form key corporate_rfq.
 * Does not invent B2B procurement workflows.
 */
export function CorporateRfqSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "Corporate & bulk orders";
  const body =
    contentString(content, "body") ||
    "Request a quote for verified catalog products. Pricing confirms after review.";
  const cta = asCta(content.cta) ?? { label: "Start RFQ", href: "/corporate" };

  return (
    <section className="w-full bg-surface-container-low px-margin-sm py-10 lg:px-margin" data-cms-section={section.key}>
      <div className="container-shop max-w-3xl">
        <h2 className="typo-editorial text-[length:var(--text-headline-lg)] text-charcoal">{headline}</h2>
        <p className="mt-2 text-[length:var(--text-body-md)] text-muted">{body}</p>
        {cta.href && cta.label ? (
          <Link
            href={cta.href}
            className="mt-6 inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary"
          >
            {cta.label}
          </Link>
        ) : null}
      </div>
    </section>
  );
}
