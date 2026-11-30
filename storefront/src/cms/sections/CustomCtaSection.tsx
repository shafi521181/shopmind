import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { asCta, contentString } from "@/cms/section-utils";

export function CustomCtaSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline");
  const body = contentString(content, "body");
  const cta = asCta(content.cta);
  const variant = section.layout_variant ?? "banner";

  return (
    <section
      className="w-full px-margin-sm py-space-xl lg:px-margin"
      data-cms-section={section.key}
      data-layout={variant}
    >
      <div
        className={`mx-auto max-w-[1440px] space-y-space-md ${
          variant === "banner"
            ? "rounded-xl bg-surface-container-lowest p-space-xl text-center shadow-sm"
            : ""
        }`}
      >
        {headline ? <h2 className="font-headline-lg text-headline-lg text-on-surface">{headline}</h2> : null}
        {body ? <p className="font-body-md text-body-md text-on-surface-variant">{body}</p> : null}
        {cta?.href && cta.label ? (
          <Link
            href={cta.href}
            className="inline-flex rounded-full bg-on-surface px-6 py-2.5 font-label-md text-label-md font-semibold text-surface"
          >
            {cta.label}
          </Link>
        ) : null}
      </div>
    </section>
  );
}
