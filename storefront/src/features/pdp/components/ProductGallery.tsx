"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/cn";
import type { ProductMedia } from "@/types/catalog";

export function ProductGallery({
  media,
  productTitle,
  focusUrl,
}: {
  media: ProductMedia[];
  productTitle: string;
  /** When set (e.g. the selected variant's image), the gallery jumps to the matching item. */
  focusUrl?: string;
}) {
  const items =
    media.length > 0
      ? media
      : [{ url: "/placeholders/product.svg", alt: productTitle }];
  const [index, setIndex] = useState(0);
  const [appliedFocus, setAppliedFocus] = useState<string | undefined>(undefined);
  if (focusUrl !== appliedFocus) {
    setAppliedFocus(focusUrl);
    const match = focusUrl ? items.findIndex((item) => item.url === focusUrl) : -1;
    if (match >= 0) setIndex(match);
  }
  const active = items[Math.min(index, items.length - 1)]!;

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-surface-low">
        <Image
          src={active.url}
          alt={active.alt}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
        />
      </div>
      {items.length > 1 ? (
        <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="Product images">
          {items.map((item, i) => (
            <li key={`${item.url}-${i}`}>
              <button
                type="button"
                aria-label={`Show image ${i + 1}`}
                aria-current={i === index}
                className={cn(
                  "relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-surface-low",
                  i === index ? "border-ai-violet" : "border-transparent",
                )}
                onClick={() => setIndex(i)}
              >
                <Image
                  src={item.url}
                  alt=""
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
