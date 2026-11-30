import Image from "next/image";
import Link from "next/link";
import type { HomepagePromoBanner } from "@/types/homepage";

export function HomePromoBanners({ banners }: { banners: HomepagePromoBanner[] }) {
  const dominant = banners.find((b) => b.layout === "dominant");
  const supporting = banners.filter((b) => b.layout === "supporting");

  if (banners.length === 0) return null;

  return (
    <section className="w-full bg-surface py-6 md:py-10" aria-label="Promotional collections">
      <div className="container-shop">
        {/* Mobile/tablet: first full (col-12), next two half/half (col-6). Desktop: 2+1 mosaic. */}
        <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-3">
          {dominant ? (
            <div className="group relative col-span-2 flex min-h-[320px] flex-col justify-end overflow-hidden rounded-3xl p-6 shadow-[var(--shadow-card)] md:min-h-[400px] md:p-10 lg:col-span-2 lg:min-h-[440px] lg:p-12">
              <Image
                src={dominant.imageUrl}
                alt={dominant.imageAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 66vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-inverse/90 via-inverse/40 to-transparent" />
              <div className="relative z-10 max-w-lg text-white">
                <span className="mb-2 inline-block text-[length:var(--text-label-sm)] font-bold uppercase tracking-widest text-primary-fixed">
                  {dominant.eyebrow}
                </span>
                <h3 className="typo-editorial mb-3 text-[length:var(--text-headline-lg)] font-medium leading-tight md:text-[length:var(--text-headline-xl)]">
                  {dominant.title}
                </h3>
                {dominant.description ? (
                  <p className="mb-5 text-[length:var(--text-body-md)] text-white/80 md:mb-6">
                    {dominant.description}
                  </p>
                ) : null}
                <Link
                  href={dominant.href}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[length:var(--text-label-lg)] font-bold text-inverse shadow-[var(--shadow-soft)] transition hover:bg-warm-ivory md:px-6 md:py-3"
                >
                  {dominant.ctaLabel}
                  <span aria-hidden>→</span>
                </Link>
              </div>
            </div>
          ) : null}

          <div className="col-span-2 grid grid-cols-2 gap-4 md:gap-6 lg:col-span-1 lg:flex lg:flex-col">
            {supporting.map((banner) => (
              <div
                key={banner.id}
                className="group relative flex min-h-[180px] flex-col justify-end overflow-hidden rounded-3xl bg-inverse p-4 shadow-[var(--shadow-card)] md:min-h-[210px] md:p-6 lg:flex-1"
              >
                <Image
                  src={banner.imageUrl}
                  alt={banner.imageAlt}
                  fill
                  sizes="(max-width: 1024px) 50vw, 33vw"
                  className="object-cover opacity-70 transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-inverse/90 via-transparent to-transparent" />
                <div className="relative z-10 text-white">
                  <span className="text-[length:var(--text-label-sm)] font-semibold uppercase tracking-wider text-white/70">
                    {banner.eyebrow}
                  </span>
                  <h4 className="typo-editorial mt-0.5 mb-2 text-[length:var(--text-headline-sm)] font-medium">
                    {banner.title}
                  </h4>
                  <Link
                    href={banner.href}
                    className="inline-flex items-center gap-1 text-[length:var(--text-label-md)] font-semibold text-primary-fixed transition-colors hover:text-white"
                  >
                    {banner.ctaLabel} <span aria-hidden>→</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
