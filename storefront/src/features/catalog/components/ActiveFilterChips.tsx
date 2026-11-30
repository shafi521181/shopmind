"use client";

import type { FilterFacet, ListingQuery } from "@/types/catalog";
import { Button } from "@/components/ui/Button";

export function ActiveFilterChips({
  query,
  facets,
  onClearAll,
  onRemove,
}: {
  query: ListingQuery;
  facets: FilterFacet[];
  onClearAll: () => void;
  onRemove: (patch: Partial<ListingQuery>) => void;
}) {
  const chips: { id: string; label: string; remove: () => void }[] = [];

  if (query.q) {
    chips.push({
      id: "q",
      label: `Search: ${query.q}`,
      remove: () => onRemove({ q: undefined }),
    });
  }

  for (const brand of query.brand ?? []) {
    const label =
      facets.find((f) => f.key === "brand")?.options?.find((o) => o.value === brand)
        ?.label ?? brand;
    chips.push({
      id: `brand-${brand}`,
      label: `Brand: ${label}`,
      remove: () =>
        onRemove({ brand: (query.brand ?? []).filter((b) => b !== brand) }),
    });
  }

  for (const a of query.availability ?? []) {
    chips.push({
      id: `av-${a}`,
      label: `Availability: ${a.replaceAll("_", " ")}`,
      remove: () =>
        onRemove({
          availability: (query.availability ?? []).filter((x) => x !== a),
        }),
    });
  }

  if (query.minPrice != null || query.maxPrice != null) {
    chips.push({
      id: "price",
      label: `Price: ${query.minPrice ?? "…"} – ${query.maxPrice ?? "…"}`,
      remove: () => onRemove({ minPrice: undefined, maxPrice: undefined }),
    });
  }

  if (query.attributes) {
    for (const [key, values] of Object.entries(query.attributes)) {
      const facet = facets.find((f) => f.key === `attr.${key}`);
      for (const value of values) {
        const optLabel =
          facet?.options?.find((o) => o.value === value)?.label ?? value;
        chips.push({
          id: `attr-${key}-${value}`,
          label: `${facet?.label ?? key}: ${optLabel}`,
          remove: () => {
            const nextValues = values.filter((v) => v !== value);
            const nextAttrs = { ...(query.attributes ?? {}) };
            if (nextValues.length) nextAttrs[key] = nextValues;
            else delete nextAttrs[key];
            onRemove({
              attributes: Object.keys(nextAttrs).length ? nextAttrs : undefined,
            });
          },
        });
      }
    }
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <button
          key={chip.id}
          type="button"
          className="inline-flex min-h-9 items-center gap-2 rounded-full bg-soft-violet px-3 text-[length:var(--text-label-md)] font-semibold text-ai-violet"
          onClick={chip.remove}
        >
          {chip.label}
          <span aria-hidden>×</span>
        </button>
      ))}
      <Button type="button" variant="ghost" size="sm" onClick={onClearAll}>
        Clear all
      </Button>
    </div>
  );
}
