import Link from "next/link";
import type { HomepagePromoTeaser } from "@/types/homepage";
import { ArrowRight, Sparkles, Truck } from "@/components/icons";

export function HomePromoTeaser({ teaser }: { teaser: HomepagePromoTeaser }) {
  return (
    <section className="w-full border-b border-border/40 bg-surface-low" aria-label="Seasonal preview">
      <div className="container-shop flex flex-col items-start justify-between gap-2.5 py-2.5 text-[length:var(--text-label-md)] text-muted md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary-fixed px-2 py-0.5 text-[length:var(--text-label-sm)] font-semibold text-primary">
            <Sparkles className="h-3 w-3" strokeWidth={1.75} aria-hidden />
            {teaser.badge}
          </span>
          <span className="font-medium tracking-[-0.01em] text-charcoal">{teaser.message}</span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {teaser.deliveryHint ? (
            <span className="hidden items-center gap-1.5 text-muted lg:inline-flex">
              <Truck className="h-3.5 w-3.5 text-primary" strokeWidth={1.6} aria-hidden />
              {teaser.deliveryHint}
            </span>
          ) : null}
          <Link
            href={teaser.ctaHref}
            className="inline-flex items-center gap-1 text-[length:var(--text-label-md)] font-semibold text-primary transition-colors hover:text-primary-container"
          >
            {teaser.ctaLabel}
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
