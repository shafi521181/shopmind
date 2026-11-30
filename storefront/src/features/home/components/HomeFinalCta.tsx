import Link from "next/link";
import type { HomepagePayload } from "@/types/homepage";

export function HomeFinalCta({
  finalCta,
}: {
  finalCta: HomepagePayload["finalCta"];
}) {
  return (
    <section className="container-shop py-16 md:py-20" aria-labelledby="home-final-cta-heading">
      <div className="rounded-3xl bg-inverse px-6 py-12 text-center text-white md:px-12">
        <h2
          id="home-final-cta-heading"
          className="typo-editorial text-[length:var(--text-headline-xl)]"
        >
          {finalCta.title}
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-[length:var(--text-body-lg)] text-white/80">
          {finalCta.description}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={finalCta.primaryCta.href}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-8 text-[length:var(--text-label-lg)] font-bold text-white shadow-[var(--shadow-ai)] hover:brightness-110"
          >
            {finalCta.primaryCta.label}
          </Link>
          <Link
            href={finalCta.secondaryCta.href}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-white px-8 text-[length:var(--text-label-lg)] font-bold text-inverse hover:bg-warm-ivory"
          >
            {finalCta.secondaryCta.label}
          </Link>
        </div>
      </div>
    </section>
  );
}
