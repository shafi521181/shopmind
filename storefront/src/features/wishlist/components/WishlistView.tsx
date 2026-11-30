"use client";

import Image from "next/image";
import Link from "next/link";
import { useWishlist } from "@/providers/WishlistProvider";
import { useCommerce } from "@/providers/CommerceProvider";
import { useBagActions } from "@/hooks/useBagActions";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProductAvailability } from "@/components/commerce/ProductAvailability";
import { ProductPrice } from "@/components/commerce/ProductPrice";
import { CompareButton } from "@/components/commerce/CompareButton";
import { formatMoney } from "@/lib/format-money";
import { wishlistCollectionsEnabled } from "@/config/auth";
import { createWishlistCollection } from "@/services/wishlist";

export function WishlistView() {
  const { snapshot, hydrated, remove, refresh } = useWishlist();
  const { toggleCompare, isCompared } = useCommerce();
  const { addToBag } = useBagActions();
  const { user } = useAuth();
  const { push } = useToast();

  if (!hydrated) return <p className="text-gray">Loading saved items…</p>;

  if (!snapshot.items.length) {
    return (
      <EmptyState
        title="Wishlist is empty"
        description={
          user
            ? "Save products from Shop or PDP. Guest items sync when you sign in."
            : "Save products as a guest — they’ll sync when you create an account."
        }
        action={
          <Link href="/shop" className="font-semibold text-ai-violet underline">
            Browse shop
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <p className="rounded-xl border border-border bg-white px-4 py-3 text-[length:var(--text-label-md)] text-gray">
        Wishlist source: {snapshot.source}
        {user ? " · signed-in sync" : " · guest device storage"}
      </p>

      {wishlistCollectionsEnabled() ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[length:var(--text-label-md)] font-semibold">Collections</p>
          {snapshot.collections.map((c) => (
            <span key={c.id} className="rounded-full bg-surface-low px-3 py-1 text-[length:var(--text-label-sm)]">
              {c.name}
            </span>
          ))}
          {user ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                createWishlistCollection(user.id, `Collection ${snapshot.collections.length + 1}`);
                refresh();
              }}
            >
              New collection
            </Button>
          ) : null}
        </div>
      ) : (
        <p className="text-[length:var(--text-label-sm)] text-outline">
          Wishlist collections appear when enabled by configuration.
        </p>
      )}

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {snapshot.items.map((item) => (
          <li
            key={item.id}
            className="flex gap-4 rounded-2xl border border-border bg-white p-4 shadow-[var(--shadow-soft)]"
          >
            <Link
              href={item.slug ? `/products/${item.slug}` : "/shop"}
              className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-surface-low"
            >
              <Image src={item.imageUrl} alt={item.imageAlt} fill sizes="96px" className="object-cover" />
            </Link>
            <div className="min-w-0 flex-1 space-y-2">
              {item.brand ? (
                <p className="text-[length:var(--text-label-sm)] font-semibold uppercase text-ai-violet">
                  {item.brand}
                </p>
              ) : null}
              <Link
                href={item.slug ? `/products/${item.slug}` : "/shop"}
                className="font-semibold hover:underline"
              >
                {item.title}
              </Link>
              <ProductPrice price={item.price} compareAtPrice={item.compareAtPrice} />
              <ProductAvailability status={item.availability} />
              {item.priceChanged && item.previousPrice ? (
                <p className="text-[length:var(--text-label-sm)] text-promo-ink">
                  Price changed from {formatMoney(item.previousPrice)} (verified catalog delta)
                </p>
              ) : null}
              {item.unavailable ? (
                <p className="text-[length:var(--text-label-sm)] text-error">Unavailable in catalog</p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={item.unavailable}
                  onClick={() => {
                    const variantId = item.variantId;
                    if (!variantId) {
                      push({
                        title: "Couldn’t move to bag",
                        description: "Open the product page to choose a variant.",
                        tone: "error",
                      });
                      return;
                    }
                    void addToBag({
                      productId: item.productId,
                      variantId,
                      quantity: 1,
                    }).then((result) => {
                      if (!result.ok) {
                        push({
                          title: "Couldn’t move to bag",
                          description: result.message,
                          tone: "error",
                        });
                        return;
                      }
                      push({ title: "Moved to bag", description: item.title, tone: "success" });
                    });
                  }}
                >
                  Move to bag
                </Button>
                <CompareButton
                  active={isCompared(item.productId)}
                  disabled={item.unavailable}
                  onToggle={() => {
                    const r = toggleCompare(item.productId);
                    if (!r.ok) {
                      push({
                        title: "Compare limit reached",
                        description: r.message,
                        tone: "error",
                      });
                    }
                  }}
                />
                <Button size="sm" variant="ghost" onClick={() => remove(item.id)}>
                  Remove
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
