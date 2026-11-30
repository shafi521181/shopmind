"use client";

import type { MouseEvent, ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { cn } from "@/lib/cn";
import { getPageItems } from "@/lib/pagination-utils";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const stepClass = cn(
  "inline-flex h-9 items-center justify-center gap-1 rounded-full bg-surface-container-lowest px-2.5 font-label-md text-label-md text-on-surface-variant shadow-sm transition-colors sm:h-10 sm:px-4",
  focusRing,
);

const numberClass = cn(
  "inline-flex h-9 w-9 items-center justify-center rounded-full font-label-md text-label-md shadow-sm transition-colors sm:h-10 sm:w-10",
  focusRing,
);

function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function PageLink({
  page,
  href,
  onSelect,
  className,
  children,
  ...aria
}: {
  page: number;
  href: string;
  onSelect: (page: number) => void;
  className: string;
  children: ReactNode;
  "aria-label"?: string;
  "aria-current"?: "page";
}) {
  return (
    <a
      href={href}
      className={className}
      onClick={(event) => {
        if (!isPlainLeftClick(event)) return;
        event.preventDefault();
        onSelect(page);
      }}
      {...aria}
    >
      {children}
    </a>
  );
}

/** Previous / page numbers / Next. Links are real `?page=N` URLs so listings stay crawlable. */
export function PaginationNumbers({
  currentPage,
  totalPages,
  hrefForPage,
  onSelect,
  label = "Pagination",
}: {
  currentPage: number;
  totalPages: number;
  hrefForPage: (page: number) => string;
  onSelect: (page: number) => void;
  label?: string;
}) {
  if (totalPages <= 1) return null;
  const items = getPageItems(currentPage, totalPages);
  const isFirst = currentPage <= 1;
  const isLast = currentPage >= totalPages;

  const previousContent = (
    <>
      <ChevronLeft className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden />
      <span className="sr-only sm:not-sr-only">Previous</span>
    </>
  );
  const nextContent = (
    <>
      <span className="sr-only sm:not-sr-only">Next</span>
      <ChevronRight className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden />
    </>
  );

  return (
    <nav aria-label={label}>
      <ul className="flex items-center justify-center gap-1 sm:gap-2">
        <li>
          {isFirst ? (
            <span className={cn(stepClass, "cursor-not-allowed opacity-50")} aria-disabled="true">
              {previousContent}
            </span>
          ) : (
            <PageLink
              page={currentPage - 1}
              href={hrefForPage(currentPage - 1)}
              onSelect={onSelect}
              className={cn(stepClass, "hover:text-on-surface")}
              aria-label="Previous page"
            >
              {previousContent}
            </PageLink>
          )}
        </li>
        {items.map((item) =>
          typeof item === "number" ? (
            <li key={item}>
              <PageLink
                page={item}
                href={hrefForPage(item)}
                onSelect={onSelect}
                aria-label={`Page ${item}`}
                aria-current={item === currentPage ? "page" : undefined}
                className={cn(
                  numberClass,
                  item === currentPage
                    ? "bg-primary font-bold text-on-primary"
                    : "bg-surface-container-lowest text-on-surface hover:bg-surface-container",
                )}
              >
                {item}
              </PageLink>
            </li>
          ) : (
            <li key={item} aria-hidden className="px-0.5 text-on-surface-variant sm:px-1">
              …
            </li>
          ),
        )}
        <li>
          {isLast ? (
            <span className={cn(stepClass, "cursor-not-allowed opacity-50")} aria-disabled="true">
              {nextContent}
            </span>
          ) : (
            <PageLink
              page={currentPage + 1}
              href={hrefForPage(currentPage + 1)}
              onSelect={onSelect}
              className={cn(stepClass, "hover:text-on-surface")}
              aria-label="Next page"
            >
              {nextContent}
            </PageLink>
          )}
        </li>
      </ul>
    </nav>
  );
}
