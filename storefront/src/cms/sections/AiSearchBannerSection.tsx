"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SectionRendererProps } from "@/cms/section-registry";
import { contentArray, contentString } from "@/cms/section-utils";
import { Ms } from "@/cms/sections/Ms";

export function AiSearchBannerSection({ section }: SectionRendererProps) {
  const router = useRouter();
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "How can we help?";
  const placeholder = contentString(content, "placeholder") || "Search help articles…";
  const chips = contentArray<string | { text?: string }>(content, "chips");
  const [q, setQ] = useState("");

  return (
    <section
      className="w-full bg-surface-container-low px-margin-sm py-space-xl lg:px-margin"
      data-cms-section={section.key}
    >
      <div className="mx-auto max-w-3xl space-y-space-md text-center">
        <h1 className="font-headline-2xl text-headline-2xl tracking-tight text-on-surface">{headline}</h1>
        <form
          className="relative"
          onSubmit={(e) => {
            e.preventDefault();
            const query = q.trim();
            if (!query) return;
            router.push(`/search?q=${encodeURIComponent(query)}`);
          }}
        >
          <Ms name="search" className="absolute top-3.5 left-4 text-[22px] text-outline" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-full bg-surface-container-lowest py-3.5 pr-4 pl-12 font-body-lg text-body-lg text-on-surface shadow-sm placeholder:text-on-surface-variant focus:outline-none"
            aria-label="Help search"
          />
        </form>
        {chips.length > 0 ? (
          <div className="flex flex-wrap justify-center gap-2 pt-space-xs">
            {chips.map((chip, i) => {
              const text = typeof chip === "string" ? chip : chip.text || "";
              if (!text) return null;
              return (
                <button
                  key={`${text}-${i}`}
                  type="button"
                  className="rounded-full bg-surface-container-lowest px-3 py-1.5 font-label-sm text-label-sm text-on-surface-variant shadow-sm hover:text-on-surface"
                  onClick={() => {
                    setQ(text);
                    router.push(`/search?q=${encodeURIComponent(text)}`);
                  }}
                >
                  {text}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </section>
  );
}
