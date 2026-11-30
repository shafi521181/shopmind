import Link from "next/link";
import type { HomepageBrandTile } from "@/types/homepage";

export function HomeBrands({ brands }: { brands: HomepageBrandTile[] }) {
  if (brands.length === 0) return null;

  return (
    <section className="w-full bg-surface py-10 md:py-16" id="brands" aria-labelledby="home-brands-heading">
      <div className="container-shop">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-widest text-primary">
              Maisons & artisans
            </span>
            <h2
              id="home-brands-heading"
              className="typo-editorial mt-1 text-[length:var(--text-headline-xl)] text-charcoal"
            >
              Brands Worth Exploring
            </h2>
          </div>
          <Link
            href="/brands"
            className="inline-flex items-center gap-1 text-[length:var(--text-label-lg)] font-semibold text-muted transition-colors hover:text-charcoal"
          >
            View all brands <span aria-hidden>→</span>
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-7">
          {brands.map((brand) => (
            <Link
              key={brand.id}
              href={brand.href}
              className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl bg-white p-6 text-center shadow-[var(--shadow-soft)] transition-all hover:shadow-[var(--shadow-card)]"
            >
              <span className="typo-editorial text-[length:var(--text-headline-sm)] font-semibold tracking-tight text-charcoal transition-colors group-hover:text-primary">
                {brand.name}
              </span>
              <span className="mt-1 text-[length:var(--text-label-sm)] text-outline">
                {brand.tagline}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
