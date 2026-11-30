import Image from "next/image";
import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { asCta, contentArray, contentString, safeCmsHref } from "@/cms/section-utils";
import { apiAssetUrl } from "@/lib/mappers/catalog";

type PromoCard = {
  id?: string;
  eyebrow?: string;
  title?: string;
  description?: string;
  href?: string;
  ctaLabel?: string;
  imageUrl?: string;
  imageAlt?: string;
  layout?: "dominant" | "supporting";
};

function mediaUrl(value: unknown): string | null {
  if (typeof value === "string" && value) return apiAssetUrl(value) ?? value;
  if (value && typeof value === "object") {
    const url = (value as { url?: unknown }).url;
    if (typeof url === "string" && url) return apiAssetUrl(url) ?? url;
  }
  return null;
}

/**
 * wide/compact — single strip
 * trio — asymmetric Stitch mosaic (dominant 2-col + two supporting)
 */
export function PromoBannerSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const variant = section.layout_variant ?? "wide";
  const items = contentArray<PromoCard>(content, "items");

  if (variant === "trio") {
    const cards =
      items.length > 0
        ? items.map((item) => ({
            ...item,
            href: safeCmsHref(item.href, "/deals"),
          }))
        : [
            {
              id: "1",
              eyebrow: contentString(content, "eyebrow") || "Collection",
              title: contentString(content, "headline") || "Featured campaign",
              description: contentString(content, "body") || undefined,
              href: asCta(content.cta)?.href || "/deals",
              ctaLabel: asCta(content.cta)?.label || "Explore",
              imageUrl: mediaUrl(content.media) || "/placeholders/product.svg",
              imageAlt: contentString(content, "headline") || "Campaign",
              layout: "dominant" as const,
            },
          ];

    const dominant =
      cards.find((c) => c.layout === "dominant") ??
      cards[0] ??
      null;
    const supporting = cards.filter((c) => c !== dominant).slice(0, 2);

    return (
      <section
        className="w-full bg-surface py-6 md:py-10"
        data-cms-section={section.key}
        data-layout="trio"
        aria-label="Promotional collections"
      >
        <div className="container-shop">
          <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-3">
            {dominant ? (
              <div className="group relative col-span-2 flex min-h-[320px] flex-col justify-end overflow-hidden rounded-3xl p-6 shadow-[var(--shadow-card)] md:min-h-[400px] md:p-10 lg:col-span-2 lg:min-h-[440px] lg:p-12">
                <Image
                  src={apiAssetUrl(dominant.imageUrl) || "/placeholders/product.svg"}
                  alt={dominant.imageAlt || dominant.title || "Promotion"}
                  fill
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-inverse/90 via-inverse/40 to-transparent" />
                <div className="relative z-10 max-w-lg text-white">
                  {dominant.eyebrow ? (
                    <span className="mb-2 inline-block text-[length:var(--text-label-sm)] font-bold uppercase tracking-widest text-primary-fixed">
                      {dominant.eyebrow}
                    </span>
                  ) : null}
                  {dominant.title ? (
                    <h3 className="typo-editorial mb-3 text-[length:var(--text-headline-lg)] font-medium leading-tight md:text-[length:var(--text-headline-xl)]">
                      {dominant.title}
                    </h3>
                  ) : null}
                  {dominant.description ? (
                    <p className="mb-5 text-[length:var(--text-body-md)] text-white/80 md:mb-6">
                      {dominant.description}
                    </p>
                  ) : null}
                  {dominant.href && dominant.ctaLabel ? (
                    <Link
                      href={dominant.href}
                      className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[length:var(--text-label-lg)] font-bold text-inverse shadow-[var(--shadow-soft)] transition hover:bg-warm-ivory md:px-6 md:py-3"
                    >
                      {dominant.ctaLabel}
                      <span aria-hidden>→</span>
                    </Link>
                  ) : null}
                </div>
              </div>
            ) : null}

            <div className="col-span-2 grid grid-cols-2 gap-4 md:gap-6 lg:col-span-1 lg:flex lg:flex-col">
              {supporting.map((banner, i) => (
                <div
                  key={banner.id ?? `${banner.title}-${i}`}
                  className="group relative flex min-h-[180px] flex-col justify-end overflow-hidden rounded-3xl bg-inverse p-4 shadow-[var(--shadow-card)] md:min-h-[210px] md:p-6 lg:flex-1"
                >
                  <Image
                    src={apiAssetUrl(banner.imageUrl) || "/placeholders/product.svg"}
                    alt={banner.imageAlt || banner.title || "Promotion"}
                    fill
                    sizes="(max-width: 1024px) 50vw, 33vw"
                    className="object-cover opacity-70 transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-inverse/90 via-transparent to-transparent" />
                  <div className="relative z-10 text-white">
                    {banner.eyebrow ? (
                      <span className="text-[length:var(--text-label-sm)] font-semibold uppercase tracking-wider text-white/70">
                        {banner.eyebrow}
                      </span>
                    ) : null}
                    {banner.title ? (
                      <h4 className="typo-editorial mt-0.5 mb-2 text-[length:var(--text-headline-sm)] font-medium">
                        {banner.title}
                      </h4>
                    ) : null}
                    {banner.href && banner.ctaLabel ? (
                      <Link
                        href={banner.href}
                        className="inline-flex items-center gap-1 text-[length:var(--text-label-md)] font-semibold text-primary-fixed transition-colors hover:text-white"
                      >
                        {banner.ctaLabel} <span aria-hidden>→</span>
                      </Link>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  const headline = contentString(content, "headline");
  const body = contentString(content, "body");
  const cta = asCta(content.cta);

  return (
    <section
      className={`w-full px-margin-sm py-space-lg lg:px-margin ${
        variant === "compact" ? "bg-surface-container-low" : "bg-primary-container"
      }`}
      data-cms-section={section.key}
      data-layout={variant}
    >
      <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <div>
          {headline ? (
            <h2
              className={`font-headline-md text-headline-md ${
                variant === "compact" ? "text-on-surface" : "text-on-primary-container"
              }`}
            >
              {headline}
            </h2>
          ) : null}
          {body ? (
            <p
              className={`mt-1 font-body-md text-body-md ${
                variant === "compact" ? "text-on-surface-variant" : "text-on-primary-container/90"
              }`}
            >
              {body}
            </p>
          ) : null}
        </div>
        {cta?.href && cta.label ? (
          <Link
            href={cta.href}
            className="rounded-full bg-surface px-6 py-2.5 font-label-md text-label-md font-semibold text-on-surface"
          >
            {cta.label}
          </Link>
        ) : null}
      </div>
    </section>
  );
}
