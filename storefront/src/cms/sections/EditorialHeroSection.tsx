import Image from "next/image";
import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { asCta, contentString } from "@/cms/section-utils";
import { Ms } from "@/cms/sections/Ms";
import { apiAssetUrl } from "@/lib/mappers/catalog";

/**
 * Stitch-preserving editorial hero (About / Journal patterns).
 * Variants: asymmetric | centered | split
 */
export function EditorialHeroSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const variant = section.layout_variant ?? "asymmetric";
  const eyebrow = contentString(content, "eyebrow");
  const headline = contentString(content, "headline");
  const subheadline = contentString(content, "subheadline");
  const body = contentString(content, "body") || subheadline;
  const cta = asCta(content.cta);
  const media =
    content.media && typeof content.media === "object"
      ? (content.media as { url?: string; alt?: string })
      : null;
  const imageUrl = apiAssetUrl(typeof content.imageUrl === "string" ? content.imageUrl : media?.url);
  const imageAlt =
    typeof content.imageAlt === "string" ? content.imageAlt : media?.alt || headline || "Editorial";

  if (variant === "centered") {
    return (
      <section
        className="relative w-full overflow-hidden bg-surface px-margin-sm py-space-xl lg:px-margin"
        data-cms-section={section.key}
        data-layout={variant}
      >
        <div className="mx-auto max-w-3xl space-y-space-md text-center">
          {eyebrow ? (
            <span className="block font-label-sm text-label-sm font-semibold tracking-widest text-primary-container uppercase">
              {eyebrow}
            </span>
          ) : null}
          <h1 className="font-headline-2xl text-headline-2xl tracking-tight text-on-surface">{headline}</h1>
          {body ? (
            <p className="font-body-xl text-body-xl leading-relaxed text-on-surface-variant">{body}</p>
          ) : null}
          {cta?.href && cta.label ? (
            <div className="pt-space-sm">
              <Link
                href={cta.href}
                className="inline-flex items-center gap-space-xs rounded-full bg-on-surface px-8 py-3.5 font-label-lg text-label-lg font-semibold text-surface transition-all hover:bg-tertiary"
              >
                {cta.label}
                <Ms name="arrow_forward" className="text-[18px]" />
              </Link>
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section
      className="relative w-full overflow-hidden px-margin-sm pt-space-xl pb-space-xl lg:px-margin"
      data-cms-section={section.key}
      data-layout={variant}
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-gutter lg:grid-cols-12">
        <div
          className={`flex flex-col justify-center space-y-space-lg ${
            variant === "split" ? "lg:col-span-6" : "lg:col-span-7 lg:pr-space-xl"
          }`}
        >
          {eyebrow ? (
            <div className="inline-flex items-center gap-space-xs font-label-sm text-label-sm font-semibold tracking-widest text-primary-container uppercase">
              <Ms name="all_inclusive" className="text-[16px]" />
              <span>{eyebrow}</span>
            </div>
          ) : null}
          <h1 className="font-headline-2xl text-headline-2xl leading-[1.05] tracking-tight text-on-surface">
            {headline}
          </h1>
          {body ? (
            <p className="max-w-xl font-body-xl text-body-xl leading-relaxed text-on-surface-variant">
              {body}
            </p>
          ) : null}
          {cta?.href && cta.label ? (
            <div className="flex flex-wrap items-center gap-space-md pt-space-sm">
              <Link
                href={cta.href}
                className="flex items-center gap-space-xs rounded-full bg-on-surface px-8 py-3.5 font-label-lg text-label-lg font-semibold text-surface shadow-sm transition-all hover:bg-tertiary"
              >
                <span>{cta.label}</span>
                <Ms name="arrow_forward" className="text-[18px]" />
              </Link>
            </div>
          ) : null}
        </div>
        {imageUrl ? (
          <div className={`relative mt-space-lg lg:mt-0 ${variant === "split" ? "lg:col-span-6" : "lg:col-span-5"}`}>
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface-container shadow-xl">
              <Image src={imageUrl} alt={imageAlt} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 40vw" />
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
