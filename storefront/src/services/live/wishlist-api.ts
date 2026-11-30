import { apiClient, type ApiData } from "@/lib/api-client";
import type { WishlistItemView, WishlistSnapshot } from "@/types/wishlist";

type ApiWishlistPayload = {
  source?: string;
  items?: WishlistItemView[];
  collections?: WishlistSnapshot["collections"];
  active?: boolean;
  item?: WishlistItemView;
};

function mapSnapshot(data: ApiWishlistPayload): WishlistSnapshot {
  return {
    source: "api",
    items: (data.items ?? []).map((item) => ({
      ...item,
      id: String(item.id),
      productId: String(item.productId ?? (item as { product_id?: string }).product_id ?? ""),
      variantId: item.variantId ?? (item as { variant_id?: string }).variant_id ?? undefined,
      addedAt: item.addedAt ?? (item as { added_at?: string }).added_at ?? new Date().toISOString(),
      title: item.title,
      slug: item.slug,
      imageUrl: item.imageUrl ?? (item as { image_url?: string }).image_url ?? "/placeholders/product.svg",
      imageAlt: item.imageAlt ?? (item as { image_alt?: string }).image_alt ?? item.title,
      brand: item.brand,
      price: item.price,
      compareAtPrice: item.compareAtPrice ?? (item as { compare_at_price?: WishlistItemView["compareAtPrice"] }).compare_at_price,
      availability: item.availability,
      unavailable: Boolean(item.unavailable),
    })),
    collections: data.collections ?? [],
  };
}

export async function liveGetWishlist(): Promise<WishlistSnapshot> {
  const res = await apiClient<ApiData<ApiWishlistPayload>>({ path: "/wishlist" });
  return mapSnapshot(res.data);
}

export async function liveWishlistContains(productId: string | number): Promise<boolean> {
  const res = await apiClient<ApiData<{ saved: boolean }>>({
    path: `/wishlist/contains?product_id=${encodeURIComponent(String(productId))}`,
  });
  return Boolean(res.data.saved);
}

export async function liveAddWishlistItem(
  productId: string | number,
  variantId?: string | number,
): Promise<WishlistSnapshot> {
  const res = await apiClient<ApiData<ApiWishlistPayload>>({
    path: "/wishlist/items",
    method: "POST",
    csrf: true,
    body: {
      product_id: Number(productId),
      ...(variantId != null && variantId !== ""
        ? { product_variant_id: Number(variantId) }
        : {}),
    },
  });
  return mapSnapshot(res.data);
}

export async function liveRemoveWishlistProduct(productId: string | number): Promise<WishlistSnapshot> {
  const res = await apiClient<ApiData<ApiWishlistPayload>>({
    path: `/wishlist/products/${encodeURIComponent(String(productId))}`,
    method: "DELETE",
    csrf: true,
  });
  return mapSnapshot(res.data);
}

export async function liveRemoveWishlistItem(itemId: string | number): Promise<WishlistSnapshot> {
  const res = await apiClient<ApiData<ApiWishlistPayload>>({
    path: `/wishlist/items/${encodeURIComponent(String(itemId))}`,
    method: "DELETE",
    csrf: true,
  });
  return mapSnapshot(res.data);
}

export async function liveSyncWishlist(
  items: Array<{ productId: string; variantId?: string }>,
): Promise<WishlistSnapshot> {
  const res = await apiClient<ApiData<ApiWishlistPayload>>({
    path: "/wishlist/sync",
    method: "POST",
    csrf: true,
    body: {
      items: items
        .map((i) => ({
          product_id: Number(i.productId),
          ...(i.variantId ? { product_variant_id: Number(i.variantId) } : {}),
        }))
        .filter((i) => Number.isFinite(i.product_id) && i.product_id > 0),
    },
  });
  return mapSnapshot(res.data);
}
