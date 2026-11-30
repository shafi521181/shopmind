"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import type { Category } from "@/types/catalog";
import { cn } from "@/lib/cn";
import { shopMedia } from "@/data/fixtures/shop-media";

const FALLBACK_THUMBS: Record<string, string> = {
  "fashion-silks": shopMedia.catFashion,
  "audio-tech": shopMedia.catAudio,
  "home-living": shopMedia.catHome,
  fragrance: shopMedia.catFragrance,
  leather: shopMedia.catLeather,
};

export function ShopCategoryPillars({
  categories,
  activeSlug,
  totalCount,
}: {
  categories: Category[];
  activeSlug?: string;
  totalCount: number;
}) {
  const pillars = categories.filter((c) => !c.parentId).slice(0, 6);

  return (
    <section className="w-full py-4 md:py-5" aria-label="Curation pillars">
      <div className="container-shop">
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="text-[length:var(--text-label-sm)] font-semibold uppercase tracking-wider text-muted">
            Curation pillars
          </span>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1 text-[length:var(--text-label-sm)] font-semibold text-primary hover:underline"
          >
            View all disciplines
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
          </Link>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link
            href="/shop"
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-[length:var(--text-label-md)] font-semibold whitespace-nowrap shadow-[var(--shadow-soft)] transition",
              !activeSlug
                ? "bg-inverse text-white"
                : "bg-white text-charcoal hover:bg-surface-low",
            )}
          >
            All disciplines ({totalCount})
          </Link>

          {pillars.map((category) => {
            const active = activeSlug === category.slug;
            const thumb =
              (category.imageUrl && !category.imageUrl.includes("placeholder")
                ? category.imageUrl
                : FALLBACK_THUMBS[category.slug]) ?? shopMedia.catFashion;
            return (
              <Link
                key={category.id}
                href={`/categories/${category.slug}`}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2.5 rounded-full px-4 py-2 text-[length:var(--text-label-md)] whitespace-nowrap shadow-[var(--shadow-soft)] transition",
                  active
                    ? "bg-inverse font-semibold text-white"
                    : "bg-white text-charcoal hover:bg-surface-low",
                )}
              >
                <span className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full">
                  <Image src={thumb} alt="" fill sizes="24px" className="object-cover" />
                </span>
                <span>{category.title}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
