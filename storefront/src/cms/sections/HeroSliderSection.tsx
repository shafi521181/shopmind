import type { SectionRendererProps } from "@/cms/section-registry";
import { asCta, contentArray, contentString } from "@/cms/section-utils";
import { HeroSliderClient } from "@/cms/sections/HeroSliderClient";

type RawSlide = {
  eyebrow?: string;
  headline?: string;
  body?: string;
  subheadline?: string;
  imageUrl?: string;
  imageAlt?: string;
  media?: { url?: string; alt?: string } | null;
  cta?: { label?: string; href?: string };
};

export function HeroSliderSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const variant = section.layout_variant ?? "full_bleed";
  const headline = contentString(content, "headline");
  const subheadline = contentString(content, "subheadline") || contentString(content, "body");
  const eyebrow = contentString(content, "eyebrow");
  const media =
    content.media && typeof content.media === "object"
      ? (content.media as { url?: string; alt?: string })
      : null;
  const topImage =
    (typeof content.imageUrl === "string" && content.imageUrl) || media?.url || undefined;
  const topAlt =
    (typeof content.imageAlt === "string" && content.imageAlt) || media?.alt || undefined;
  const topCta = asCta(content.cta);

  const rawSlides = contentArray<RawSlide>(content, "slides");
  const slides =
    rawSlides.length > 0
      ? rawSlides.map((s) => ({
          eyebrow: s.eyebrow || eyebrow,
          headline: s.headline || headline,
          body: s.body || s.subheadline || subheadline,
          imageUrl: s.imageUrl || s.media?.url || topImage,
          imageAlt: s.imageAlt || s.media?.alt || topAlt,
          cta: asCta(s.cta) ?? topCta ?? undefined,
        }))
      : [
          {
            eyebrow,
            headline,
            body: subheadline,
            imageUrl: topImage,
            imageAlt: topAlt,
            cta: topCta ?? undefined,
          },
        ];

  return (
    <HeroSliderClient
      slides={slides}
      variant={variant}
      autoplay={Boolean(content.autoplay)}
      intervalMs={typeof content.interval_ms === "number" ? content.interval_ms : 6000}
      sectionKey={section.key}
    />
  );
}
