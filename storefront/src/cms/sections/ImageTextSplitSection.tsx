import Image from "next/image";
import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { asCta, contentString } from "@/cms/section-utils";
import { Ms } from "@/cms/sections/Ms";
import { apiAssetUrl } from "@/lib/mappers/catalog";

export function ImageTextSplitSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const variant = section.layout_variant ?? "image_left";
  const imageLeft = variant !== "image_right";
  const headline = contentString(content, "headline");
  const body = contentString(content, "body");
  const eyebrow = contentString(content, "eyebrow");
  const cta = asCta(content.cta);
  const media =
    content.media && typeof content.media === "object"
      ? (content.media as { url?: string; alt?: string })
      : null;
  const imageUrl = apiAssetUrl(typeof content.imageUrl === "string" ? content.imageUrl : media?.url);
  const imageAlt = typeof content.imageAlt === "string" ? content.imageAlt : media?.alt || headline;

  return (
    <section
      className="w-full px-margin-sm py-space-xl lg:px-margin"
      data-cms-section={section.key}
      data-layout={variant}
      id={section.key}
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-gutter lg:grid-cols-12">
        <div
          className={`relative ${imageLeft ? "order-2 lg:order-1" : "order-2 lg:order-2"} lg:col-span-6`}
        >
          {imageUrl ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-surface-container shadow-md">
              <Image
                src={imageUrl}
                alt={imageAlt || ""}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
          ) : (
            <div className="aspect-[4/3] rounded-xl bg-surface-container-low" aria-hidden />
          )}
        </div>
        <div
          className={`flex flex-col space-y-space-md ${
            imageLeft ? "order-1 lg:order-2 lg:pl-space-lg" : "order-1 lg:order-1 lg:pr-space-lg"
          } lg:col-span-6`}
        >
          {eyebrow ? (
            <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
              {eyebrow}
            </span>
          ) : null}
          <h2 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">{headline}</h2>
          {body ? (
            <div className="space-y-space-sm font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
              <p>{body}</p>
            </div>
          ) : null}
          {cta?.href && cta.label ? (
            <Link
              href={cta.href}
              className="inline-flex items-center gap-space-xs font-label-md text-label-md font-semibold text-primary"
            >
              {cta.label}
              <Ms name="arrow_forward" className="text-[16px]" />
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
