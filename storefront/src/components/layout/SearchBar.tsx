"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { Camera, Sparkles } from "@/components/icons";
import { SearchSuggestionPanel, suggestionItems } from "./SearchSuggestionPanel";
import { useSearchSuggestions } from "./useSearchSuggestions";

export function SearchBar({
  className,
  id = "site-search",
  autoFocus = false,
  dim = true,
  onSubmitted,
}: {
  className?: string;
  id?: string;
  autoFocus?: boolean;
  dim?: boolean;
  onSubmitted?: () => void;
}) {
  const router = useRouter();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const suggestions = useSearchSuggestions(query, open);
  const items = useMemo(() => suggestionItems(suggestions.data), [suggestions.data]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [query, suggestions.status]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
    onSubmitted?.();
  };

  const submitQuery = () => {
    const q = query.trim();
    go(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && items[activeIndex]) {
      go(items[activeIndex].href);
      return;
    }
    submitQuery();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && open) {
      e.preventDefault();
      setActiveIndex((current) => Math.min(current + 1, Math.max(items.length - 1, 0)));
    } else if (e.key === "ArrowUp" && open) {
      e.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, -1));
    } else if (e.key === "Enter" && open && activeIndex >= 0 && items[activeIndex]) {
      e.preventDefault();
      go(items[activeIndex].href);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const showPanel = open;
  const activeId = activeIndex >= 0 ? `${listId}-opt-${activeIndex}` : undefined;

  return (
    <div className={cn("relative w-full", className)}>
      {showPanel && dim ? (
        <button
          type="button"
          aria-label="Dismiss search suggestions"
          className="fixed inset-0 z-40 bg-charcoal/20 motion-reduce:transition-none"
          onClick={() => setOpen(false)}
        />
      ) : null}
      <form role="search" onSubmit={submit} className="relative z-50 w-full">
        <label htmlFor={id} className="sr-only">
          Search products
        </label>
        <span
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-primary"
          aria-hidden
        >
          <Sparkles className="h-[18px] w-[18px]" strokeWidth={1.6} />
        </span>
        <input
          ref={inputRef}
          id={id}
          name="q"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          value={query}
          autoFocus={autoFocus}
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          placeholder="Search products, styles, or describe what you need…"
          className="min-h-11 w-full rounded-full border border-border/60 bg-white py-2 pl-11 pr-[4.5rem] text-[length:var(--text-body-md)] text-charcoal shadow-[var(--shadow-soft)] placeholder:text-outline/70 transition focus:border-primary/25 focus:outline-none focus:ring-2 focus:ring-primary/15 motion-reduce:transition-none"
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            className="absolute right-[5.25rem] top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:text-primary"
            onClick={() => {
              setQuery("");
              setActiveIndex(-1);
              inputRef.current?.focus();
            }}
          >
            ×
          </button>
        ) : null}
        <button
          type="button"
          className="absolute right-11 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-low hover:text-primary motion-reduce:transition-none"
          aria-label="Visual search"
          title="Visual search"
          onClick={() => go("/search?visual=1")}
        >
          <Camera className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden />
        </button>
        <button
          type="submit"
          className="absolute right-1.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-primary-container/10 text-primary transition-colors hover:bg-primary-container/20 motion-reduce:transition-none"
          aria-label="Search"
          title="Search"
        >
          <Sparkles className="h-[16px] w-[16px]" strokeWidth={1.6} aria-hidden />
        </button>
        {showPanel ? (
          <SearchSuggestionPanel
            id={listId}
            query={query}
            data={suggestions.data}
            status={suggestions.status}
            error={suggestions.error}
            activeIndex={activeIndex}
            onHover={setActiveIndex}
            onPick={go}
          />
        ) : null}
      </form>
    </div>
  );
}
