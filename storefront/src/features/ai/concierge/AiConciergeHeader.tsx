"use client";

import Link from "next/link";

export function AiConciergeHeader({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex select-none items-center justify-between bg-surface-container-low px-space-md py-space-sm">
      <div className="flex min-w-0 items-center gap-space-sm">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-container shadow-md">
          <span className="material-symbols-outlined text-[18px] text-on-primary" aria-hidden>auto_awesome</span>
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-space-xs">
            <h2 id="concierge-title" className="whitespace-nowrap font-headline-sm text-base leading-tight text-on-surface md:text-headline-sm">
              ShopMind AI
            </h2>
            <span className="rounded-full bg-primary-fixed px-1.5 py-0.5 font-label-sm text-[10px] uppercase tracking-tight text-on-primary-fixed">
              Concierge
            </span>
          </div>
          <p className="truncate font-label-sm text-label-sm text-on-surface-variant">
            Catalog shopping assistant
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-space-xs">
        <button
          type="button"
          className="flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-variant focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          onClick={onClose}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden>remove</span>
          <span className="sr-only">Minimize concierge</span>
        </button>
        <Link
          href="/ai"
          className="flex items-center gap-0.5 rounded-full bg-primary-fixed px-space-sm py-1 font-label-sm text-label-sm text-on-primary-fixed hover:bg-primary-fixed-dim focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          onClick={onClose}
        >
          Studio
          <span className="material-symbols-outlined text-[14px]" aria-hidden>north_east</span>
        </Link>
        <button
          type="button"
          className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-variant focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          onClick={onClose}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden>close</span>
          <span className="sr-only">Close concierge</span>
        </button>
      </div>
    </div>
  );
}
