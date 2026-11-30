import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { asCta, contentString } from "@/cms/section-utils";

export function GlobalFooterCtaSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "Ready to shop?";
  const cta = asCta(content.cta) ?? { label: "Browse the shop", href: "/shop" };

  return (
    <section className="w-full bg-charcoal px-margin-sm py-10 lg:px-margin" data-cms-section={section.key}>
      <div className="container-shop flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <h2 className="typo-editorial text-[length:var(--text-headline-lg)] text-white">{headline}</h2>
        {cta.href && cta.label ? (
          <Link href={cta.href} className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-charcoal">
            {cta.label}
          </Link>
        ) : null}
      </div>
    </section>
  );
}
