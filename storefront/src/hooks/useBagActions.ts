"use client";

import { useCallback } from "react";
import { ApiError } from "@/lib/api-client";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";
import { useCommerce } from "@/providers/CommerceProvider";
import { useLiveCart } from "@/providers/LiveCartProvider";
import type { AvailabilityStatus } from "@/types/catalog";

export type BagAddInput = {
  productId: string;
  variantId: string;
  quantity?: number;
};

export type BagAddResult = { ok: true } | { ok: false; message: string };

/**
 * Single session cart CTA adapter.
 * Live mode → LiveCartProvider (Laravel cart). Fixture mode → CommerceProvider localStorage.
 * Never dual-writes when live cart is authoritative.
 */
export function useBagActions() {
  const commerce = useCommerce();
  const liveCart = useLiveCart();
  const live = !checkoutFixturesEnabled();

  const canQuickAdd = useCallback(
    (
      productId: string,
      variantId: string | undefined,
      availability?: AvailabilityStatus,
    ): boolean => {
      if (!variantId) return false;
      if (availability === "out_of_stock") return false;
      if (live) {
        const n = Number(variantId);
        return Number.isInteger(n) && n > 0;
      }
      return commerce.canAddToCart(productId, variantId);
    },
    [commerce, live],
  );

  const addToBag = useCallback(
    async (input: BagAddInput): Promise<BagAddResult> => {
      const quantity = input.quantity ?? 1;
      if (live) {
        const variantId = Number(input.variantId);
        if (!Number.isInteger(variantId) || variantId < 1) {
          return {
            ok: false,
            message: "This product is not connected to a sellable variant.",
          };
        }
        try {
          await liveCart.addItem(variantId, quantity);
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            message: err instanceof ApiError ? err.message : "Could not add this item.",
          };
        }
      }

      const result = commerce.addToCart({
        productId: input.productId,
        variantId: input.variantId,
        quantity,
      });
      if (!result.ok) {
        return { ok: false, message: result.message ?? "Could not add this item." };
      }
      return { ok: true };
    },
    [commerce, live, liveCart],
  );

  return { live, canQuickAdd, addToBag, pending: live ? liveCart.pending : false };
}
