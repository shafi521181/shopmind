"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { apiAssetUrl } from "@/lib/mappers/catalog";
import type { SearchSuggestions } from "./useSearchSuggestions";

export type SuggestionItem = {
  key: string;
  href: string;
  label: string;
};

export function suggestionItems(data: SearchSuggestions): SuggestionItem[] {
  const items: SuggestionItem[] = [];
  for (const query of data.groups.queries) {
    items.push({ key: `q:${query.q}`, href: query.url, label: query.label });
  }
  for (const product of data.groups.products) {
    items.push({ key: `p:${product.id}`, href: product.url, label: product.name });
  }
  for (const brand of data.groups.brands) {
    items.push({ key: `b:${brand.id}`, href: brand.url, label: brand.name });
  }
  for (const category of data.groups.categories) {
    items.push({ key: `c:${category.id}`, href: category.url, label: category.name });
  }
  if (data.query.trim()) {
    items.push({
      key: "all",
      href: `/search?q=${encodeURIComponent(data.query.trim())}`,
      label: `View all results for “${data.query.trim()}”`,
    });
  }
  return items;
}

function money(formatted: string) {
  const amount = Number(formatted);
  if (!Number.isFinite(amount)) return formatted;
  return `৳${amount.toLocaleString("en-BD", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function SearchSuggestionPanel({
  id,
  query,
  data,
  status,
  error,
  activeIndex,
  onHover,
  onPick,
}: {
  id: string;
  query: string;
  data: SearchSuggestions;
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  activeIndex: number;
  onHover: (index: number) => void;
  onPick: (href: string) => void;
}) {
  const items = suggestionItems(data);
  const trimmed = query.trim();
  let cursor = 0;

  return (
    <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 max-h-[min(70vh,32rem)] overflow-y-auto rounded-2xl border border-border/70 bg-white p-2 text-left shadow-[var(--shadow-md)] motion-safe:transition-opacity">
      {trimmed.length < 2 ? (
        <p className="px-3 py-3 text-[length:var(--text-body-md)] text-muted">
          Type a product, brand, or category.
        </p>
      ) : null}
      {status === "loading" && trimmed.length >= 2 ? (
        <p className="px-3 py-2 text-[length:var(--text-label-md)] text-muted" role="status">
          Looking up the catalog…
        </p>
      ) : null}
      {status === "error" ? (
        <p className="px-3 py-3 text-[length:var(--text-body-md)] text-charcoal" role="alert">
          {error}
        </p>
      ) : null}
      {status === "ready" && items.length === 1 ? (
        <p className="px-3 py-2 text-[length:var(--text-label-md)] text-muted">No matching suggestions.</p>
      ) : null}

      {trimmed.length >= 2 ? (
        <div id={id} role="listbox" aria-label="Search suggestions">
          {data.groups.queries.length > 0 ? (
            <section role="group" aria-label="Suggestions" className="py-1">
              <h2 aria-hidden="true" className="px-3 py-1 text-[length:var(--text-label-sm)] font-semibold uppercase tracking-wider text-muted">
                Suggestions
              </h2>
              {data.groups.queries.map((item) => {
                const index = cursor++;
                return (
                  <Option key={item.q} active={index === activeIndex} id={`${id}-opt-${index}`} onHover={() => onHover(index)} onPick={() => onPick(item.url)}>
                    {item.label}
                  </Option>
                );
              })}
            </section>
          ) : null}

      {data.groups.products.length > 0 ? (
        <section role="group" aria-label="Products" className="py-1">
          <h2 aria-hidden="true" className="px-3 py-1 text-[length:var(--text-label-sm)] font-semibold uppercase tracking-wider text-muted">
            Products
          </h2>
          {data.groups.products.map((product) => {
            const index = cursor++;
            const image = apiAssetUrl(product.image_url);
            const compare = product.price.compare_at_amount_minor;
            const onSale = compare != null && compare > product.price.amount_minor;
            return (
              <Option key={product.id} active={index === activeIndex} id={`${id}-opt-${index}`} onHover={() => onHover(index)} onPick={() => onPick(product.url)}>
                <span className="flex min-w-0 items-center gap-3">
                  {image ? (
                    <Image src={image} alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-md object-cover" />
                  ) : (
                    <span className="h-12 w-12 shrink-0 rounded-md bg-surface-low" aria-hidden />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-charcoal">{product.name}</span>
                    <span className="block truncate text-[length:var(--text-label-md)] text-muted">
                      {product.brand?.name ? `${product.brand.name} · ` : ""}
                      {money(product.price.formatted)}
                      {onSale && product.price.compare_at_formatted ? (
                        <span className="ml-2 line-through">{money(product.price.compare_at_formatted)}</span>
                      ) : null}
                    </span>
                  </span>
                </span>
              </Option>
            );
          })}
        </section>
      ) : null}

      {data.groups.brands.length > 0 ? (
        <section role="group" aria-label="Brands" className="py-1">
          <h2 aria-hidden="true" className="px-3 py-1 text-[length:var(--text-label-sm)] font-semibold uppercase tracking-wider text-muted">
            Brands
          </h2>
          {data.groups.brands.map((brand) => {
            const index = cursor++;
            return (
              <Option key={brand.id} active={index === activeIndex} id={`${id}-opt-${index}`} onHover={() => onHover(index)} onPick={() => onPick(brand.url)}>
                {brand.name}
              </Option>
            );
          })}
        </section>
      ) : null}

      {data.groups.categories.length > 0 ? (
        <section role="group" aria-label="Categories" className="py-1">
          <h2 aria-hidden="true" className="px-3 py-1 text-[length:var(--text-label-sm)] font-semibold uppercase tracking-wider text-muted">
            Categories
          </h2>
          {data.groups.categories.map((category) => {
            const index = cursor++;
            return (
              <Option key={category.id} active={index === activeIndex} id={`${id}-opt-${index}`} onHover={() => onHover(index)} onPick={() => onPick(category.url)}>
                {category.name}
              </Option>
            );
          })}
        </section>
      ) : null}

      {trimmed ? (
        <Option
          active={cursor === activeIndex}
          id={`${id}-opt-${cursor}`}
          onHover={() => onHover(cursor)}
          onPick={() => onPick(`/search?q=${encodeURIComponent(trimmed)}`)}
        >
          View all results for “{trimmed}”
        </Option>
      ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Option({
  id,
  active,
  onHover,
  onPick,
  children,
}: {
  id: string;
  active: boolean;
  onHover: () => void;
  onPick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      id={id}
      type="button"
      role="option"
      aria-selected={active}
      onMouseEnter={onHover}
      onClick={onPick}
      className={`block min-h-11 w-full rounded-xl px-3 py-2 text-left text-[length:var(--text-body-md)] text-charcoal transition-colors ${
        active ? "bg-primary/10 text-primary" : "hover:bg-surface-low"
      }`}
    >
      {children}
    </button>
  );
}
