"use client";

import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { primaryNav, isNavActive, type NavItem } from "@/config/navigation";
import { IconButton } from "@/components/ui/IconButton";
import { X } from "@/components/icons";
import { BrandLogo } from "./BrandLogo";
import { cn } from "@/lib/cn";

export function MobileNavDrawer({
  open,
  onClose,
  pathname,
  search,
  isAuthenticated = false,
  items = primaryNav,
}: {
  open: boolean;
  onClose: () => void;
  pathname: string;
  search: string;
  isAuthenticated?: boolean;
  items?: NavItem[];
}) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] xl:hidden" role="presentation">
      <button
        type="button"
        className="absolute inset-0 bg-inverse/50"
        aria-label="Close navigation overlay"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="absolute left-0 top-0 flex h-full w-[min(100vw-3rem,22rem)] flex-col bg-white shadow-[var(--shadow-md)]"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <BrandLogo compact />
          <IconButton ref={closeRef} label="Close menu" onClick={onClose} size="sm">
            <X className="h-4 w-4" strokeWidth={1.6} />
          </IconButton>
        </div>
        <p id={titleId} className="sr-only">
          Main navigation
        </p>
        <nav className="flex-1 overflow-y-auto p-2">
          <ul className="space-y-1">
            {items.map((item) => (
              <MobileNavLink
                key={item.id}
                item={item}
                active={isNavActive(pathname, search, item)}
                onNavigate={onClose}
              />
            ))}
          </ul>
          <div className="mt-4 space-y-1 border-t border-border pt-4">
            <Link
              href={isAuthenticated ? "/account" : "/login"}
              className="flex min-h-11 items-center rounded-xl px-3 font-semibold text-charcoal hover:bg-surface-low"
              onClick={onClose}
            >
              {isAuthenticated ? "Account" : "Sign in"}
            </Link>
            <Link
              href="/ai"
              className="flex min-h-11 items-center rounded-xl px-3 font-semibold text-ai-violet hover:bg-soft-violet"
              onClick={onClose}
            >
              AI assistant
            </Link>
          </div>
        </nav>
      </aside>
    </div>
  );
}

function MobileNavLink({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate: () => void;
}) {
  const children = item.children ?? [];
  return (
    <li>
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex min-h-11 items-center rounded-xl px-3 text-[length:var(--text-label-lg)] font-semibold transition",
          active ? "bg-soft-violet text-ai-violet" : "text-charcoal hover:bg-surface-low",
        )}
        onClick={onNavigate}
      >
        {item.label}
      </Link>
      {children.length > 0 ? (
        <ul className="ml-3 mt-1 space-y-1 border-l border-border pl-2" aria-label={`${item.label} submenu`}>
          {children.map((child) => (
            <li key={child.id}>
              <Link
                href={child.href}
                className="flex min-h-10 items-center rounded-lg px-3 text-[length:var(--text-label-md)] text-muted hover:bg-surface-low hover:text-charcoal"
                onClick={onNavigate}
              >
                {child.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}
