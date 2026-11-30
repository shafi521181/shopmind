import Image from "next/image";
import Link from "next/link";
import { Sparkles, ShieldCheck } from "@/components/icons";
import { shopMedia } from "@/data/fixtures/shop-media";

export function ShopEditorialHero({
  totalItems,
}: {
  totalItems: number;
}) {
  return (
    <section className="w-full pt-4 md:pt-6" aria-labelledby="shop-editorial-heading">
      <div className="container-shop">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-[length:var(--text-label-md)] text-muted">
          <Link href="/" className="transition hover:text-primary">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="transition hover:text-primary">
            Shop
          </Link>
          <span>/</span>
          <span className="font-semibold text-charcoal">All Products</span>
          <span className="ml-1 rounded-full bg-surface-container px-2 py-0.5 text-[length:var(--text-label-sm)] text-charcoal">
            {totalItems} {totalItems === 1 ? "item" : "items"}
          </span>
        </div>

        <div className="grid grid-cols-1 items-center gap-6 rounded-2xl bg-white p-6 shadow-[var(--shadow-soft)] md:gap-8 md:p-8 lg:grid-cols-12 lg:p-10">
          <div className="flex flex-col justify-center gap-4 lg:col-span-6">
            <div className="inline-flex items-center gap-1.5 text-[length:var(--text-label-sm)] font-semibold uppercase tracking-[0.12em] text-primary">
              <Sparkles className="h-4 w-4" strokeWidth={1.6} aria-hidden />
              The ShopMind Edit
            </div>
            <h1
              id="shop-editorial-heading"
              className="typo-editorial text-[length:var(--text-headline-xl)] leading-[1.1] tracking-[-0.02em] text-charcoal md:text-[length:var(--text-headline-2xl)]"
            >
              Discover Something <span className="italic font-normal">Extraordinary</span>.
            </h1>
            <p className="max-w-xl text-[length:var(--text-body-lg)] text-muted">
              Thoughtfully selected essentials and contemporary craft — browse with classic
              filters; AI assists only when you ask.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="inline-flex items-center gap-2 rounded-full bg-surface-low px-3 py-1.5 text-[length:var(--text-label-md)] text-charcoal">
                <span className="h-2 w-2 animate-pulse rounded-full bg-secondary-container" />
                Shipping options confirm at checkout
              </div>
              <div className="inline-flex items-center gap-1.5 text-[length:var(--text-label-md)] text-muted">
                <ShieldCheck className="h-4 w-4 text-primary" strokeWidth={1.6} aria-hidden />
                Catalog facts from listings only — never invented
              </div>
            </div>
          </div>

          <div className="relative grid grid-cols-2 gap-3 lg:col-span-6 lg:gap-4">
            <div className="group relative aspect-[4/5] overflow-hidden rounded-xl shadow-[var(--shadow-md)]">
              <Image
                src={shopMedia.editorialJamdani}
                alt="Heritage weaves — Jamdani and silk textiles"
                fill
                sizes="(max-width: 1024px) 50vw, 25vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-inverse/70 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 text-white">
                <span className="block text-[length:var(--text-label-sm)] uppercase tracking-wider opacity-80">
                  Heritage weaves
                </span>
                <span className="typo-editorial text-[length:var(--text-headline-sm)]">
                  Dhaka Jamdani &amp; Silk
                </span>
              </div>
            </div>
            <div className="group relative mt-6 aspect-[4/5] overflow-hidden rounded-xl shadow-[var(--shadow-md)]">
              <Image
                src={shopMedia.editorialAudio}
                alt="High-craft audio in a minimalist interior"
                fill
                sizes="(max-width: 1024px) 50vw, 25vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-inverse/70 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 text-white">
                <span className="block text-[length:var(--text-label-sm)] uppercase tracking-wider opacity-80">
                  Acoustic precision
                </span>
                <span className="typo-editorial text-[length:var(--text-headline-sm)]">
                  High-Craft Audio
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
