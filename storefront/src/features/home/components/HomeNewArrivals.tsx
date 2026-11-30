"use client";

import Image from "next/image";
import Link from "next/link";
import type { HomepageNewArrivals } from "@/types/homepage";
import { formatMoney } from "@/lib/format-money";
import { useBagActions } from "@/hooks/useBagActions";
import { useToast } from "@/components/ui/Toast";
import { EmptyState } from "@/components/ui/EmptyState";

export function HomeNewArrivals({ data }: { data: HomepageNewArrivals }) {
  const { canQuickAdd, addToBag } = useBagActions();
  const { push } = useToast();

  return (
    <section className="w-full bg-surface py-10 md:py-16" aria-labelledby="home-new-arrivals-heading">
      <div className="container-shop">
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          <div className="group relative flex min-h-[520px] flex-col justify-end overflow-hidden rounded-3xl bg-inverse p-8 shadow-[var(--shadow-md)] md:p-12 lg:col-span-5">
            <Image
              src={data.imageUrl}
              alt={data.imageAlt}
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-inverse/95 via-inverse/40 to-transparent" />
            <div className="relative z-10 text-white">
              <span className="mb-2 block text-[length:var(--text-label-sm)] font-bold uppercase tracking-widest text-primary-fixed">
                {data.eyebrow}
              </span>
              <h2
                id="home-new-arrivals-heading"
                className="typo-editorial mb-3 text-[length:var(--text-headline-xl)] font-medium leading-tight"
              >
                {data.title}
              </h2>
              <p className="mb-6 text-[length:var(--text-body-md)] text-white/80">{data.description}</p>
              <Link
                href={data.ctaHref}
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[length:var(--text-label-lg)] font-bold text-inverse shadow-[var(--shadow-soft)] transition hover:bg-warm-ivory"
              >
                {data.ctaLabel}
                <span aria-hidden>→</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
            {data.products.length === 0 ? (
              <div className="sm:col-span-2">
                <EmptyState
                  title="No new arrivals"
                  description="New listings appear when the catalog marks them as recent."
                />
              </div>
            ) : (
              data.products.map((product) => {
                const variantId = product.defaultVariantId;
                const cartReady = canQuickAdd(product.id, variantId, product.availability);

                return (
                  <div
                    key={product.id}
                    className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-[var(--shadow-soft)] transition-all hover:shadow-[var(--shadow-card)]"
                  >
                    <Link href={`/products/${product.slug}`} className="block">
                      <div className="relative mb-3 aspect-square w-full overflow-hidden rounded-xl bg-surface-container">
                        <Image
                          src={product.imageUrl}
                          alt={product.imageAlt}
                          fill
                          sizes="(max-width: 768px) 50vw, 20vw"
                          className="object-cover"
                        />
                        {product.badges?.[0] ? (
                          <span className="absolute left-2 top-2 rounded-full bg-inverse px-2 py-0.5 text-[length:var(--text-label-sm)] text-white">
                            {product.badges[0]}
                          </span>
                        ) : null}
                      </div>
                      {product.brand ? (
                        <span className="text-[length:var(--text-label-sm)] text-outline">
                          {product.brand}
                        </span>
                      ) : null}
                      <h4 className="typo-editorial line-clamp-1 text-[length:var(--text-headline-sm)] font-medium text-charcoal">
                        {product.title}
                      </h4>
                    </Link>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="typo-price text-charcoal">
                        {formatMoney({
                          amount: product.price.amount,
                          currency: product.price.currency,
                        })}
                      </span>
                      {cartReady && variantId ? (
                        <button
                          type="button"
                          aria-label={`Add ${product.title} to bag`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container text-charcoal transition-colors hover:bg-inverse hover:text-white"
                          onClick={() => {
                            void addToBag({
                              productId: product.id,
                              variantId,
                              quantity: 1,
                            }).then((result) => {
                              if (!result.ok) {
                                push({
                                  title: "Couldn’t add to bag",
                                  description: result.message,
                                  tone: "error",
                                });
                                return;
                              }
                              push({
                                title: "Added to bag",
                                description: product.title,
                                tone: "success",
                              });
                            });
                          }}
                        >
                          <span aria-hidden className="text-lg leading-none">
                            +
                          </span>
                        </button>
                      ) : (
                        <Link
                          href={`/products/${product.slug}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container text-charcoal transition-colors hover:bg-inverse hover:text-white"
                          aria-label={`View ${product.title}`}
                        >
                          <span aria-hidden className="text-lg leading-none">
                            →
                          </span>
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
