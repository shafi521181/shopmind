"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Brand, Product, ProductVariant } from "@/types/catalog";
import type { Money } from "@/types/commerce";
import { ProductPrice } from "@/components/commerce/ProductPrice";
import { ProductAvailability } from "@/components/commerce/ProductAvailability";
import { QuantitySelector } from "@/components/commerce/QuantitySelector";
import { AddToCartButton } from "@/components/commerce/AddToCartButton";
import { CompareButton } from "@/components/commerce/CompareButton";
import { WishlistButton } from "@/components/commerce/WishlistButton";
import { Button } from "@/components/ui/Button";
import { VariantSelector } from "./VariantSelector";
import { useCommerce } from "@/providers/CommerceProvider";
import { useLiveCart } from "@/providers/LiveCartProvider";
import { useAuth } from "@/providers/AuthProvider";
import { ApiError } from "@/lib/api-client";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";
import { useWishlist } from "@/providers/WishlistProvider";
import { useToast } from "@/components/ui/Toast";
import { AIEntryPoint } from "@/components/ai/AIEntryPoint";
import { liveB2bPriceQuote } from "@/services/live/b2b-api";
import { useTracking } from "@/components/tracking/TrackingProvider";

function defaultVariant(product: Product): ProductVariant | null {
  return (
    product.variants.find((v) => v.availability !== "out_of_stock") ??
    product.variants[0] ??
    null
  );
}

export function PurchasePanel({
  product,
  brand,
  onVariantChange,
}: {
  product: Product;
  brand?: Brand | null;
  onVariantChange?: (variant: ProductVariant | null) => void;
}) {
  const router = useRouter();
  const { push } = useToast();
  const { user } = useAuth();
  const tracking = useTracking();
  const { addToCart, buyNowHref, toggleCompare, isCompared, compareIds } =
    useCommerce();
  const liveCart = useLiveCart();
  const { isSaved, toggle: toggleWishlist } = useWishlist();
  const trayOffset = compareIds.length > 0;
  const initial = defaultVariant(product);
  const [variantId, setVariantId] = useState<string | null>(initial?.id ?? null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState<"cart" | "buy" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [quotedUnit, setQuotedUnit] = useState<Money | null>(null);

  const variant = useMemo(
    () => product.variants.find((v) => v.id === variantId) ?? null,
    [product.variants, variantId],
  );

  const corporateEligible = Boolean(
    user && variant?.pricingSource && variant.pricingSource !== "catalog",
  );

  useEffect(() => {
    if (!corporateEligible || !variant || checkoutFixturesEnabled()) {
      setQuotedUnit(null);
      return;
    }
    const variantIdNum = Number(variant.id);
    if (!Number.isInteger(variantIdNum) || variantIdNum < 1) return;

    let cancelled = false;
    const handle = window.setTimeout(() => {
      void liveB2bPriceQuote(variantIdNum, qty)
        .then((res) => {
          if (cancelled) return;
          if (res.data.pricing_source === "catalog") {
            setQuotedUnit(null);
            return;
          }
          setQuotedUnit({
            amount: Math.round(res.data.unit_price_amount_minor / 100),
            currency: res.data.currency_code || variant.price.currency,
          });
        })
        .catch(() => {
          if (!cancelled) setQuotedUnit(null);
        });
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [corporateEligible, variant, qty]);

  const displayPrice = quotedUnit ?? variant?.price ?? product.price;
  const displayCompare =
    corporateEligible || quotedUnit
      ? (variant?.catalogPrice ?? variant?.compareAtPrice ?? product.compareAtPrice)
      : (variant?.compareAtPrice ?? product.compareAtPrice);

  useEffect(() => {
    void tracking.track("view_item", {
      items: [
        {
          item_id: String(variant?.sku || variant?.id || product.id),
          item_name: product.title,
          quantity: 1,
          price: displayPrice.amount,
        },
      ],
      currency: displayPrice.currency || "BDT",
      value: displayPrice.amount,
    });
    // Fire once per product view — not on every variant tweak.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  const liveCartPending =
    !checkoutFixturesEnabled() && (liveCart.status === "loading" || liveCart.pending);
  const unavailable =
    !variant ||
    variant.availability === "out_of_stock" ||
    product.availability === "out_of_stock" ||
    liveCartPending;

  const onAdd = async () => {
    setActionError(null);
    if (!variant) {
      setActionError("Select a variant before adding to bag.");
      return;
    }
    setLoading("cart");
    if (!checkoutFixturesEnabled()) {
      const variantId = Number(variant.id);
      if (!Number.isInteger(variantId) || variantId < 1) {
        setLoading(null);
        setActionError("This product is not connected to a sellable variant.");
        return;
      }
      try {
        await liveCart.addItem(variantId, qty);
        void tracking.track("add_to_cart", {
          items: [
            {
              item_id: variant.sku || variant.id,
              item_name: product.title,
              quantity: qty,
              price: displayPrice.amount,
            },
          ],
          currency: displayPrice.currency,
          value: displayPrice.amount * qty,
        });
        setLoading(null);
        push({
          title: "Added to bag",
          description: `${product.title} · ${variant.label}`,
          tone: "success",
        });
      } catch (err) {
        setLoading(null);
        const message = err instanceof ApiError ? err.message : "Could not add this item.";
        setActionError(message);
        push({ title: "Couldn’t add to bag", description: message, tone: "error" });
      }
      return;
    }
    await new Promise((r) => setTimeout(r, 150));
    const result = addToCart({
      productId: product.id,
      variantId: variant.id,
      quantity: qty,
    });
    setLoading(null);
    if (!result.ok) {
      setActionError(result.message);
      push({ title: "Couldn’t add to bag", description: result.message, tone: "error" });
      return;
    }
    push({
      title: "Added to bag",
      description: `${product.title} · ${variant.label}`,
      tone: "success",
    });
  };

  const onBuy = async () => {
    setActionError(null);
    if (!variant) {
      setActionError("Select a variant before buying.");
      return;
    }
    setLoading("buy");
    if (!checkoutFixturesEnabled()) {
      const variantId = Number(variant.id);
      try {
        await liveCart.addItem(variantId, qty);
        setLoading(null);
        router.push("/checkout");
      } catch (err) {
        setLoading(null);
        const message = err instanceof ApiError ? err.message : "Could not start checkout.";
        setActionError(message);
      }
      return;
    }
    await new Promise((r) => setTimeout(r, 150));
    const href = buyNowHref({
      productId: product.id,
      variantId: variant.id,
      quantity: qty,
    });
    setLoading(null);
    if (!href) {
      const message = "Purchase unavailable for this variant.";
      setActionError(message);
      push({ title: "Buy now failed", description: message, tone: "error" });
      return;
    }
    router.push(href);
  };

  const onCompare = () => {
    const result = toggleCompare(product.id);
    if (!result.ok) {
      push({
        title: "Compare limit reached",
        description: result.message,
        tone: "error",
      });
    }
  };

  return (
    <>
      <div className="space-y-5">
        {brand ? (
          <p className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-wide text-ai-violet">
            {brand.name}
          </p>
        ) : null}
        <div className="flex items-start justify-between gap-3">
          <h1 className="typo-editorial text-[length:var(--text-headline-lg)] text-charcoal">
            {product.title}
          </h1>
          <WishlistButton
            active={isSaved(product.id)}
            onToggle={() => toggleWishlist(product.id, variantId ?? undefined)}
          />
        </div>

        <ProductPrice price={displayPrice} compareAtPrice={displayCompare} />
        {corporateEligible ? (
          <p className="text-[length:var(--text-label-sm)] text-outline">
            Corporate unit price · final total confirmed in cart
          </p>
        ) : null}
        <ProductAvailability
          status={variant?.availability ?? product.availability}
          label={
            (variant?.availability ?? product.availability) === "unknown"
              ? "Availability confirms at checkout"
              : undefined
          }
        />

        <VariantSelector
          variants={product.variants}
          value={variantId}
          onChange={(id) => {
            setVariantId(id);
            setActionError(null);
            setQuotedUnit(null);
            onVariantChange?.(product.variants.find((v) => v.id === id) ?? null);
          }}
        />

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[length:var(--text-label-md)] font-semibold">Quantity</span>
          <QuantitySelector
            value={qty}
            onChange={setQty}
            disabled={unavailable}
            max={variant?.availability === "low_stock" ? 3 : 99}
          />
        </div>

        {product.policies?.shipping || product.policies?.returns ? (
          <div className="rounded-xl bg-surface-low px-4 py-3 text-[length:var(--text-body-md)] text-gray">
            {product.policies.shipping ? <p>{product.policies.shipping}</p> : null}
            {product.policies.returns ? (
              <p className="mt-1">{product.policies.returns}</p>
            ) : null}
            <p className="mt-2 text-[length:var(--text-label-sm)] text-outline">
              Policy source: {product.policies.source}
            </p>
          </div>
        ) : null}

        {actionError ? (
          <p className="text-[length:var(--text-label-md)] text-error" role="alert">
            {actionError}
          </p>
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row">
          <AddToCartButton
            price={displayPrice}
            loading={loading === "cart"}
            disabled={unavailable || !variant || loading !== null}
            onClick={onAdd}
          />
          <Button
            variant="secondary"
            fullWidth
            loading={loading === "buy"}
            disabled={unavailable || !variant || loading !== null}
            onClick={onBuy}
          >
            Buy now
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <CompareButton active={isCompared(product.id)} onToggle={onCompare} />
          <AIEntryPoint
            href={`/ai?context=product&slug=${encodeURIComponent(product.slug)}`}
            label="Ask about this product"
            variant="chip"
          />
        </div>
      </div>

      <div className={`md:hidden ${trayOffset ? "h-36" : "h-20"}`} aria-hidden />
      <div
        className={`fixed inset-x-0 z-40 border-t border-border bg-white/95 p-3 backdrop-blur md:hidden ${
          trayOffset ? "bottom-[4.5rem]" : "bottom-0"
        }`}
      >
        <div className="mx-auto flex max-w-lg items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[length:var(--text-label-md)] font-semibold">{product.title}</p>
            <ProductPrice price={displayPrice} />
          </div>
          <Button
            variant="primary"
            className="shrink-0"
            disabled={unavailable || !variant || loading !== null}
            loading={loading === "cart"}
            onClick={onAdd}
          >
            Add to Bag
          </Button>
        </div>
      </div>
    </>
  );
}
