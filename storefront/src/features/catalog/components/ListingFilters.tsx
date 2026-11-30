"use client";

import { useState } from "react";
import type { FilterFacet, ListingQuery } from "@/types/catalog";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export function ListingFilters({
  query,
  facets,
  onChange,
  className,
  hideHeader = false,
}: {
  query: ListingQuery;
  facets: FilterFacet[];
  onChange: (patch: Partial<ListingQuery>) => void;
  className?: string;
  /** Design sidebars render their own title + reset control. */
  hideHeader?: boolean;
}) {
  const priceFacet = facets.find((f) => f.key === "price");
  const [minDraft, setMinDraft] = useState(String(query.minPrice ?? ""));
  const [maxDraft, setMaxDraft] = useState(String(query.maxPrice ?? ""));

  const toggleEnum = (key: "brand" | "availability", value: string) => {
    const current =
      key === "brand" ? (query.brand ?? []) : (query.availability ?? []);
    const exists = current.includes(value as never);
    const next = exists
      ? current.filter((v) => v !== value)
      : [...current, value];
    if (key === "brand") onChange({ brand: next });
    else onChange({ availability: next as ListingQuery["availability"] });
  };

  const toggleAttr = (attrKey: string, value: string) => {
    const current = query.attributes?.[attrKey] ?? [];
    const exists = current.includes(value);
    const nextValues = exists
      ? current.filter((v) => v !== value)
      : [...current, value];
    const attributes = { ...(query.attributes ?? {}) };
    if (nextValues.length) attributes[attrKey] = nextValues;
    else delete attributes[attrKey];
    onChange({
      attributes: Object.keys(attributes).length ? attributes : undefined,
    });
  };

  return (
    <aside className={cn("space-y-6", className)} aria-label="Filters">
      <div className={cn("flex items-center justify-between gap-2", hideHeader && "hidden")}>
        <p className="text-[length:var(--text-headline-sm)] font-semibold text-charcoal">
          Refine vault
        </p>
        <button
          type="button"
          className="text-[length:var(--text-label-sm)] text-muted transition hover:text-primary"
          onClick={() =>
            onChange({
              brand: [],
              availability: [],
              minPrice: undefined,
              maxPrice: undefined,
              attributes: undefined,
            })
          }
        >
          Reset
        </button>
      </div>
      {facets
        .filter((f) => f.key === "brand" || f.key === "availability")
        .map((facet) => (
          <fieldset key={facet.key} className="space-y-2">
            <legend className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-wider text-muted">
              {facet.label}
            </legend>
            <div className="space-y-1">
              {facet.options?.map((opt) => {
                const checked =
                  facet.key === "brand"
                    ? (query.brand ?? []).includes(opt.value)
                    : (query.availability ?? []).includes(
                        opt.value as NonNullable<ListingQuery["availability"]>[number],
                      );
                return (
                  <label
                    key={opt.value}
                    className="flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-lg px-2 hover:bg-surface-low"
                  >
                    <span className="inline-flex items-center gap-2 text-[length:var(--text-body-md)]">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          toggleEnum(
                            facet.key as "brand" | "availability",
                            opt.value,
                          )
                        }
                      />
                      {opt.label}
                    </span>
                    {typeof opt.count === "number" ? (
                      <span className="text-[length:var(--text-label-sm)] text-outline">
                        {opt.count}
                      </span>
                    ) : null}
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}

      {priceFacet ? (
        <fieldset className="space-y-3">
          <legend className="text-[length:var(--text-label-md)] font-bold uppercase tracking-wide">
            {priceFacet.label}
          </legend>
          <p className="text-[length:var(--text-label-md)] text-gray">
            Range in catalog: ৳{priceFacet.min ?? 0} – ৳{priceFacet.max ?? 0}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <input
              inputMode="numeric"
              aria-label="Minimum price"
              placeholder="Min"
              value={minDraft}
              onChange={(e) => setMinDraft(e.target.value)}
              className="min-h-11 rounded-lg border border-border px-3"
            />
            <input
              inputMode="numeric"
              aria-label="Maximum price"
              placeholder="Max"
              value={maxDraft}
              onChange={(e) => setMaxDraft(e.target.value)}
              className="min-h-11 rounded-lg border border-border px-3"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              onChange({
                minPrice: minDraft ? Number(minDraft) : undefined,
                maxPrice: maxDraft ? Number(maxDraft) : undefined,
              })
            }
          >
            Apply price
          </Button>
        </fieldset>
      ) : null}

      {facets
        .filter((f) => f.key.startsWith("attr."))
        .map((facet) => {
          const attrKey = facet.key.slice(5);
          return (
            <fieldset key={facet.key} className="space-y-2">
              <legend className="text-[length:var(--text-label-md)] font-bold uppercase tracking-wide">
                {facet.label}
              </legend>
              <div className="space-y-1">
                {facet.options?.map((opt) => {
                  const checked = (query.attributes?.[attrKey] ?? []).includes(
                    opt.value,
                  );
                  return (
                    <label
                      key={opt.value}
                      className="flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-lg px-2 hover:bg-surface-low"
                    >
                      <span className="inline-flex items-center gap-2 text-[length:var(--text-body-md)]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAttr(attrKey, opt.value)}
                        />
                        {opt.label}
                      </span>
                      {typeof opt.count === "number" ? (
                        <span className="text-[length:var(--text-label-sm)] text-outline">
                          {opt.count}
                        </span>
                      ) : null}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
    </aside>
  );
}
