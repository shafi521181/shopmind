"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Ms } from "@/cms/sections/Ms";
import { apiAssetUrl } from "@/lib/mappers/catalog";

type Slide = {
  eyebrow?: string;
  headline?: string;
  body?: string;
  imageUrl?: string;
  imageAlt?: string;
  cta?: { label?: string; href?: string };
};

export function HeroSliderClient({
  slides,
  variant,
  autoplay,
  intervalMs,
  sectionKey,
}: {
  slides: Slide[];
  variant: string;
  autoplay: boolean;
  intervalMs: number;
  sectionKey: string;
}) {
  const [index, setIndex] = useState(0);
  const count = slides.length;
  const active = slides[index] ?? slides[0];

  useEffect(() => {
    if (!autoplay || count <= 1) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, Math.max(2500, intervalMs));
    return () => window.clearInterval(id);
  }, [autoplay, count, intervalMs]);

  if (!active) return null;

  const cta = active.cta;
  const imageUrl = apiAssetUrl(active.imageUrl) ?? null;
  const imageAlt = active.imageAlt || active.headline || "Hero";

  return (
    <section
      className={`relative w-full overflow-hidden ${
        variant === "minimal" ? "bg-surface px-margin-sm py-space-xl lg:px-margin" : "bg-surface"
      }`}
      data-cms-section={sectionKey}
      data-layout={variant}
    >
      <div
        className={`mx-auto grid max-w-[1440px] items-center gap-gutter ${
          variant === "split" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
        } ${variant === "full_bleed" ? "" : "px-margin-sm lg:px-margin"}`}
      >
        <div
          className={`relative space-y-space-md ${
            variant === "full_bleed" ? "px-margin-sm py-space-xl lg:px-margin" : "py-space-xl"
          }`}
        >
          {active.eyebrow ? (
            <span className="font-label-sm text-label-sm font-semibold tracking-widest text-primary-container uppercase">
              {active.eyebrow}
            </span>
          ) : null}
          <h1 className="font-headline-2xl text-headline-2xl tracking-tight text-on-surface">
            {active.headline}
          </h1>
          {active.body ? (
            <p className="max-w-xl font-body-xl text-body-xl text-on-surface-variant">{active.body}</p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            {cta?.href && cta.label ? (
              <Link
                href={cta.href}
                className="inline-flex items-center gap-2 rounded-full bg-on-surface px-8 py-3.5 font-label-lg text-label-lg font-semibold text-surface hover:bg-tertiary"
              >
                {cta.label}
                <Ms name="arrow_forward" className="text-[18px]" />
              </Link>
            ) : null}
            {count > 1 ? (
              <div className="flex items-center gap-2" aria-label="Hero slides">
                <button
                  type="button"
                  onClick={() => setIndex((prev) => (prev - 1 + count) % count)}
                  className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold"
                  aria-label="Previous slide"
                >
                  ←
                </button>
                {slides.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Go to slide ${i + 1}`}
                    aria-current={i === index ? "true" : undefined}
                    className={`h-2.5 rounded-full transition-all ${
                      i === index ? "w-6 bg-on-surface" : "w-2.5 bg-border"
                    }`}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setIndex((prev) => (prev + 1) % count)}
                  className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold"
                  aria-label="Next slide"
                >
                  →
                </button>
              </div>
            ) : null}
          </div>
        </div>
        {imageUrl && variant !== "minimal" ? (
          <div className={`relative ${variant === "full_bleed" ? "min-h-[280px] lg:min-h-[420px]" : "aspect-[4/3]"}`}>
            <Image src={imageUrl} alt={imageAlt} fill className="object-cover" sizes="100vw" priority />
          </div>
        ) : null}
      </div>
    </section>
  );
}
