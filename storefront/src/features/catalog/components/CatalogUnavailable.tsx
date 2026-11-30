"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** Shown when the live catalog API fails — never replaced with fixture products. */
export function CatalogUnavailable({
  title = "We couldn’t load products right now",
  description = "The catalog service didn’t respond. Nothing is shown rather than out-of-date or sample products.",
}: {
  title?: string;
  description?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <main className="mx-auto w-full max-w-[1440px] px-margin-sm py-space-xl md:px-margin">
      <div
        role="alert"
        data-testid="catalog-unavailable"
        className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-white px-6 py-16 text-center"
      >
        <h1 className="text-[length:var(--text-headline-sm)] font-semibold text-charcoal">{title}</h1>
        <p className="max-w-md text-gray">{description}</p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => startTransition(() => router.refresh())}
            className="rounded-full bg-on-surface px-5 py-2.5 font-label-md text-label-md font-semibold text-surface-container-lowest shadow-sm transition-colors hover:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
          >
            {pending ? "Retrying…" : "Retry"}
          </button>
          <Link href="/" className="font-label-md text-label-md font-semibold text-primary underline-offset-4 hover:underline">
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
