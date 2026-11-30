"use client";

import { useState } from "react";
import type { SectionRendererProps } from "@/cms/section-registry";
import { contentArray, contentString } from "@/cms/section-utils";
import { Ms } from "@/cms/sections/Ms";

type Item = { q?: string; a?: string; question?: string; answer?: string };

export function FaqAccordionSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline");
  const items = contentArray<Item>(content, "items");
  const variant = section.layout_variant ?? "single";
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section
      className="w-full px-margin-sm py-space-xl lg:px-margin"
      data-cms-section={section.key}
      data-layout={variant}
      id={section.key}
    >
      <div className="mx-auto max-w-[1440px] space-y-space-lg">
        {headline ? <h2 className="font-headline-lg text-headline-lg text-on-surface">{headline}</h2> : null}
        {items.length === 0 ? (
          <p className="font-body-md text-body-md text-on-surface-variant">No FAQ items yet.</p>
        ) : (
          <div className={variant === "two_column" ? "grid gap-space-md lg:grid-cols-2" : "space-y-space-sm"}>
            {items.map((item, i) => {
              const q = item.q || item.question || `Question ${i + 1}`;
              const a = item.a || item.answer || "";
              const isOpen = open === i;
              return (
                <div
                  key={`${q}-${i}`}
                  className="rounded-xl border border-surface-container-high bg-surface-container-lowest"
                >
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-3 px-space-md py-space-md text-left"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? null : i)}
                  >
                    <span className="font-label-lg text-label-lg font-semibold text-on-surface">{q}</span>
                    <Ms name={isOpen ? "expand_less" : "expand_more"} className="text-[22px] text-outline" />
                  </button>
                  {isOpen ? (
                    <div className="border-t border-surface-container px-space-md py-space-md font-body-md text-body-md text-on-surface-variant">
                      {a}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
