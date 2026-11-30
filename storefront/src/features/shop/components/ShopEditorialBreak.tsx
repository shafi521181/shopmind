import Link from "next/link";
import { shopMedia } from "@/data/fixtures/shop-media";

export function ShopEditorialBreak() {
  return (
    <section className="w-full py-2" aria-labelledby="shop-editorial-break-heading">
      <div
        className="relative overflow-hidden rounded-2xl shadow-[var(--shadow-md)]"
        style={{
          backgroundImage: `url(${shopMedia.editorialBreak})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="flex min-h-[18rem] items-center bg-gradient-to-r from-inverse/90 via-inverse/55 to-transparent md:min-h-[22rem]">
          <div className="max-w-xl space-y-4 p-6 text-white md:p-10">
            <span className="text-[length:var(--text-label-sm)] uppercase tracking-[0.14em] text-primary-fixed">
              Editorial perspective
            </span>
            <h2
              id="shop-editorial-break-heading"
              className="typo-editorial text-[length:var(--text-headline-xl)] leading-tight md:text-[length:var(--text-headline-2xl)]"
            >
              Where Craftsmanship Meets Everyday Clarity.
            </h2>
            <p className="text-[length:var(--text-body-lg)] text-white/85">
              Browse with confidence — listing pages show only what the catalog provides.
            </p>
            <Link
              href="/categories"
              className="inline-flex rounded-full bg-white px-6 py-3 text-[length:var(--text-label-lg)] font-semibold text-charcoal transition hover:bg-primary-fixed hover:text-primary"
            >
              Explore categories
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
