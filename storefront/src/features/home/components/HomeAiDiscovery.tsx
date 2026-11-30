"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { HomepageAiPrompt } from "@/types/homepage";
import type { ProductCardModel } from "@/types/commerce";
import { formatMoney } from "@/lib/format-money";
import { EmptyState } from "@/components/ui/EmptyState";
import { RefreshCw, Send, Sparkles } from "@/components/icons";
import { useWishlist } from "@/providers/WishlistProvider";
import { useBagActions } from "@/hooks/useBagActions";
import { useToast } from "@/components/ui/Toast";

export function HomeAiDiscovery({
  prompts,
  products,
}: {
  prompts: HomepageAiPrompt[];
  products: ProductCardModel[];
}) {
  const router = useRouter();
  const { isSaved, toggle } = useWishlist();
  const { canQuickAdd, addToBag } = useBagActions();
  const { push } = useToast();

  return (
    <>
      <section
        className="relative w-full bg-surface-low py-10 md:py-16"
        aria-labelledby="home-ai-picks-heading"
      >
        <div className="pointer-events-none absolute -top-24 right-1/4 h-96 w-96 rounded-full bg-primary-fixed/25 blur-3xl" />
        <div className="container-shop relative z-10">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1 text-[length:var(--text-label-sm)] font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden />
                ShopMind intelligence
              </div>
              <h2
                id="home-ai-picks-heading"
                className="typo-editorial text-[length:var(--text-headline-xl)] tracking-[-0.02em] text-charcoal"
              >
                Selected for You
              </h2>
              <p className="mt-1 text-[length:var(--text-body-md)] text-muted">
                Shown only when the assistant returns catalog products. Featured items are not substituted.
              </p>
            </div>
            <Link
              href="/ai"
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[length:var(--text-label-md)] font-semibold text-primary shadow-[var(--shadow-soft)] ring-1 ring-border/50 transition-all hover:bg-primary hover:text-white hover:ring-primary"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden />
              Refresh in AI studio
            </Link>
          </div>

          {products.length === 0 ? (
            <EmptyState
              title="No AI picks yet"
              description="Recommendations stay empty until a real ranking service is connected."
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => {
                const productId = product.id;
                const variantId = product.defaultVariantId;
                const cartReady = canQuickAdd(productId, variantId, product.availability);

                return (
                  <div
                    key={product.id}
                    className="flex flex-col justify-between rounded-2xl bg-white p-5 shadow-[var(--shadow-soft)] transition-all duration-300 hover:shadow-[var(--shadow-md)]"
                  >
                    <div>
                      <Link href={`/products/${product.slug}`} className="block">
                        <div className="relative mb-3 aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface-container">
                          <Image
                            src={product.imageUrl}
                            alt={product.imageAlt}
                            fill
                            sizes="(max-width: 768px) 50vw, 25vw"
                            className="object-cover"
                          />
                          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold text-white">
                            AI pick
                          </span>
                        </div>
                      </Link>
                      <div className="mb-3 flex items-start gap-1.5 rounded-lg bg-primary-fixed/40 p-2.5 text-[length:var(--text-label-sm)] font-medium text-on-primary-fixed">
                        Catalog suggestion — not a personalization score
                      </div>
                      <h3 className="typo-editorial mb-1 text-[length:var(--text-headline-sm)] font-medium text-charcoal">
                        <Link href={`/products/${product.slug}`} className="hover:underline">
                          {product.title}
                        </Link>
                      </h3>
                      {product.brand ? (
                        <p className="text-[length:var(--text-body-md)] text-outline">{product.brand}</p>
                      ) : null}
                    </div>
                    <div className="flex items-center justify-between pt-4">
                      <span className="typo-price text-charcoal">
                        {formatMoney({
                          amount: product.price.amount,
                          currency: product.price.currency,
                        })}
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="rounded-full bg-surface-container px-3 py-2 text-[length:var(--text-label-md)] font-semibold text-charcoal transition hover:bg-surface-high"
                          onClick={() => toggle(productId)}
                        >
                          {isSaved(productId) ? "Saved" : "Save"}
                        </button>
                        {cartReady && variantId ? (
                          <button
                            type="button"
                            className="rounded-full bg-inverse px-4 py-2 text-[length:var(--text-label-md)] font-semibold text-white transition-colors hover:bg-charcoal"
                            onClick={() => {
                              void addToBag({
                                productId,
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
                            Add to bag
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section
        className="relative w-full overflow-hidden bg-surface-container py-10 md:py-16"
        id="ai-concierge"
        aria-labelledby="home-ai-concierge-heading"
      >
        <div className="container-shop">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-5">
              <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1 text-[length:var(--text-label-sm)] font-bold text-primary">
                ShopMind conversational AI
              </div>
              <h2
                id="home-ai-concierge-heading"
                className="typo-editorial text-[length:var(--text-headline-2xl)] leading-tight text-charcoal"
              >
                Your Next Favorite Find Starts with a{" "}
                <span className="italic font-normal">Conversation.</span>
              </h2>
              <p className="text-[length:var(--text-body-lg)] text-muted">
                Describe an occasion, aesthetic, or budget. Classic browse still works without AI.
              </p>
              <div className="flex flex-col gap-2 pt-2">
                <span className="text-[length:var(--text-label-sm)] font-semibold uppercase tracking-wider text-outline">
                  Try asking:
                </span>
                <div className="flex flex-wrap gap-2">
                  {prompts.map((prompt) => (
                    <button
                      key={prompt.id}
                      type="button"
                      onClick={() => router.push(prompt.href)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-left text-[length:var(--text-label-md)] text-charcoal shadow-[var(--shadow-soft)] transition-all hover:bg-primary-fixed/40"
                    >
                      “{prompt.label}”
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-4">
                <Link
                  href="/ai"
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-8 py-3.5 text-[length:var(--text-label-lg)] font-bold text-white shadow-[var(--shadow-ai)] transition hover:brightness-110"
                >
                  Start shopping with AI
                </Link>
                <Link
                  href="/search"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-[length:var(--text-label-lg)] font-semibold text-charcoal shadow-[var(--shadow-soft)] transition hover:bg-surface-low"
                >
                  Search instead
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative w-full rounded-3xl bg-white p-6 shadow-[var(--shadow-md)] md:p-8">
                <div className="mb-6 flex items-center justify-between border-b border-surface-container pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white">
                      <span className="text-sm font-bold">AI</span>
                    </div>
                    <div>
                      <h4 className="typo-editorial text-[length:var(--text-headline-sm)] font-semibold text-charcoal">
                        ShopMind Stylist Concierge
                      </h4>
                      <span className="inline-flex items-center gap-1 text-[length:var(--text-label-sm)] font-semibold text-primary">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                        Demo preview — not a live chat transcript
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-5">
                  <div className="flex items-start justify-end gap-3">
                    <div className="max-w-md rounded-2xl rounded-tr-none bg-inverse px-5 py-3.5 text-white shadow-[var(--shadow-soft)]">
                      <p className="text-[length:var(--text-body-md)]">
                        “I need a breathable evening look for Gulshan, sophisticated accessories under
                        ৳20,000 total.”
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary text-[length:var(--text-label-sm)] font-bold text-white">
                      AI
                    </div>
                    <div className="flex-1 rounded-2xl rounded-tl-none bg-surface-low p-5">
                      <p className="mb-4 text-[length:var(--text-body-md)] text-charcoal">
                        Here’s a sample ensemble from fixture picks. Live chat will use real catalog
                        rules when the AI service is connected:
                      </p>
                      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {products.slice(0, 3).map((p) => (
                          <Link
                            key={p.id}
                            href={`/products/${p.slug}`}
                            className="flex flex-col justify-between rounded-xl bg-white p-3"
                          >
                            <div className="relative mb-2 aspect-square w-full overflow-hidden rounded-lg bg-surface-container">
                              <Image
                                src={p.imageUrl}
                                alt={p.imageAlt}
                                fill
                                sizes="120px"
                                className="object-cover"
                              />
                            </div>
                            <span className="line-clamp-1 text-[length:var(--text-label-sm)] font-semibold">
                              {p.title}
                            </span>
                            <span className="typo-price mt-1 text-[16px] text-charcoal">
                              {formatMoney({
                                amount: p.price.amount,
                                currency: p.price.currency,
                              })}
                            </span>
                          </Link>
                        ))}
                      </div>
                      <div className="flex flex-col items-center justify-between gap-3 border-t border-surface-container pt-3 sm:flex-row">
                        <span className="text-[length:var(--text-label-sm)] text-muted">
                          Sample look — open AI studio to continue
                        </span>
                        <Link
                          href="/ai"
                          className="rounded-full bg-primary px-4 py-2 text-[length:var(--text-label-md)] font-bold text-white transition hover:brightness-110"
                        >
                          Open AI studio
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-3 border-t border-surface-container pt-4">
                  <input
                    className="flex-1 rounded-full bg-surface-container px-4 py-3 text-[length:var(--text-body-md)] text-charcoal focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="Continue in AI studio…"
                    readOnly
                    onFocus={() => router.push("/ai")}
                  />
                  <Link
                    href="/ai"
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-white transition hover:brightness-110"
                    aria-label="Open AI assistant"
                  >
                    <Send className="h-4 w-4" strokeWidth={1.6} aria-hidden />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
