import { apiClient, type ApiData } from "@/lib/api-client";
import type { CartContract } from "@/types/contracts";

export async function liveGetCart(): Promise<CartContract> {
  const res = await apiClient<ApiData<CartContract>>({
    path: "/cart",
    withCartToken: true,
  });
  return res.data;
}

export async function liveAddCartItem(productVariantId: number, quantity: number): Promise<CartContract> {
  const res = await apiClient<ApiData<CartContract>>({
    path: "/cart/items",
    method: "POST",
    csrf: true,
    withCartToken: true,
    body: { product_variant_id: productVariantId, quantity },
  });
  return res.data;
}

export async function liveUpdateCartItem(itemId: number, quantity: number): Promise<CartContract> {
  const res = await apiClient<ApiData<CartContract>>({
    path: `/cart/items/${itemId}`,
    method: "PATCH",
    csrf: true,
    withCartToken: true,
    body: { quantity },
  });
  return res.data;
}

export async function liveRemoveCartItem(itemId: number): Promise<CartContract> {
  const res = await apiClient<ApiData<CartContract>>({
    path: `/cart/items/${itemId}`,
    method: "DELETE",
    csrf: true,
    withCartToken: true,
  });
  return res.data;
}

export async function liveApplyCoupon(code: string): Promise<CartContract> {
  const res = await apiClient<ApiData<CartContract>>({
    path: "/cart/coupon",
    method: "POST",
    csrf: true,
    withCartToken: true,
    body: { code },
  });
  return res.data;
}

export async function liveMergeCart(): Promise<CartContract> {
  const res = await apiClient<ApiData<CartContract>>({
    path: "/cart/merge",
    method: "POST",
    csrf: true,
    withCartToken: true,
  });
  return res.data;
}

export async function liveClearCoupon(): Promise<CartContract> {
  const res = await apiClient<ApiData<CartContract>>({
    path: "/cart/coupon",
    method: "DELETE",
    csrf: true,
    withCartToken: true,
  });
  return res.data;
}

export type CartRecoveryResult = {
  resumed: boolean;
  cart_id: number;
  source_cart_id: number;
  partial: boolean;
  removed: Array<{ sku?: string | null; reason: string }>;
  adjusted: Array<{ sku?: string | null; from: number; to: number; reason: string }>;
  warnings: string[];
  cart: CartContract;
  cart_token: string;
};

/** Redeem ABANDON-1 recovery token. Sends current cart token for safe merge when present. */
export async function liveRecoverCart(token: string, merge = true): Promise<CartRecoveryResult> {
  const res = await apiClient<ApiData<CartRecoveryResult>>({
    path: "/cart/recover",
    method: "POST",
    csrf: true,
    withCartToken: true,
    body: { token, merge },
  });
  return res.data;
}
