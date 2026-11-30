import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { asCta, contentString } from "@/cms/section-utils";

export function AiAssistantCtaSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "Shop smarter with AI";
  const body =
    contentString(content, "body") ||
    "Describe what you need — get verified catalog recommendations without leaving the store.";
  const cta = asCta(content.cta) ?? { label: "Ask ShopMind AI", href: "/ai" };
  const variant = section.layout_variant ?? "banner";

  return (
    <section
      className={`w-full px-margin-sm py-10 lg:px-margin ${
        variant === "inline" ? "bg-surface" : "bg-surface-container-low"
      }`}
      data-cms-section={section.key}
      data-layout={variant}
    >
      <div
        className={`container-shop ${
          variant === "card" ? "rounded-2xl border border-border bg-white p-8 shadow-[var(--shadow-soft)]" : ""
        }`}
      >
        <h2 className="typo-editorial text-[length:var(--text-headline-lg)] text-charcoal">{headline}</h2>
        <p className="mt-2 max-w-2xl text-[length:var(--text-body-md)] text-muted">{body}</p>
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
