import type { GalleryItem } from "@/components/media/galleryModel";
import { errorMessage } from "@/lib/errors";
import {
  attachLibraryMedia,
  deleteMedia,
  reorderMedia,
  updateCatalogMedia,
  uploadMedia,
  type CatalogMedia,
} from "@/services/catalog";
import { createAdjustment } from "@/services/inventory";
import type { VariantRow } from "@/features/catalog/product-editor/model";

export function mediaToItem(m: CatalogMedia): GalleryItem {
  return {
    key: `m-${m.id}`,
    kind: "existing",
    mediaId: m.id,
    previewUrl: m.url || m.path || null,
    alt: m.alt_text ?? "",
    isPrimary: Boolean(m.is_primary),
    variantKey: m.product_variant_id ? `v-${m.product_variant_id}` : null,
    status: "idle",
  };
}

export function sortMediaItems(media: CatalogMedia[]): GalleryItem[] {
  const sorted = [...media].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const items = sorted.map(mediaToItem);
  const pIdx = items.findIndex((i) => i.isPrimary);
  if (pIdx > 0) {
    const [p] = items.splice(pIdx, 1);
    items.unshift(p!);
  }
  return items;
}

type MediaPersistResult = { items: GalleryItem[]; errors: string[] };

/**
 * Applies staged gallery changes to a persisted product:
 * delete removed rows → upload files / copy library picks → re-link variants → reorder.
 * Failed items stay staged with `status: "error"` so the user can retry without losing them.
 */
export async function persistMedia(options: {
  productId: number;
  items: GalleryItem[];
  removedMediaIds: number[];
  originalVariantLinks: Map<number, number | null>;
  variantIdForKey: (key: string | null) => number | null;
  onItem: (key: string, patch: Partial<GalleryItem>) => void;
}): Promise<MediaPersistResult> {
  const { productId, removedMediaIds, originalVariantLinks, variantIdForKey, onItem } = options;
  const errors: string[] = [];
  const items = options.items.map((i) => ({ ...i }));

  for (const id of removedMediaIds) {
    try {
      await deleteMedia(productId, id);
    } catch (err) {
      errors.push(`Could not remove image #${id}: ${errorMessage(err)}`);
    }
  }

  for (const item of items) {
    const variantId = variantIdForKey(item.variantKey);
    if (item.kind === "existing" && item.mediaId != null) {
      const before = originalVariantLinks.get(item.mediaId) ?? null;
      if (before !== variantId) {
        try {
          await updateCatalogMedia(item.mediaId, { product_variant_id: variantId });
        } catch (err) {
          errors.push(`Could not link image to variant: ${errorMessage(err)}`);
        }
      }
      continue;
    }

    onItem(item.key, { status: "uploading", progress: 0, error: null });
    try {
      let created: CatalogMedia;
      if (item.kind === "file" && item.file) {
        const res = await uploadMedia(productId, item.file, {
          altText: item.alt || undefined,
          productVariantId: variantId ?? undefined,
          onProgress: (pct) => onItem(item.key, { progress: pct }),
        });
        created = res.data;
      } else if (item.kind === "library" && item.library) {
        const res = await attachLibraryMedia(productId, {
          source: item.library.source,
          source_media_id: item.library.id,
          alt_text: item.alt || null,
          product_variant_id: variantId,
        });
        created = res.data;
      } else {
        continue;
      }
      item.kind = "existing";
      item.mediaId = created.id;
      item.status = "idle";
      item.error = null;
      onItem(item.key, { kind: "existing", mediaId: created.id, status: "idle", progress: 100, error: null });
    } catch (err) {
      const message = errorMessage(err);
      item.status = "error";
      item.error = message;
      onItem(item.key, { status: "error", error: message });
      errors.push(`Image upload failed: ${message}`);
    }
  }

  const persisted = items.filter((i) => i.kind === "existing" && i.mediaId != null);
  if (persisted.length > 0) {
    const primaryKey = (persisted.find((i) => i.isPrimary) ?? persisted[0]!).key;
    try {
      await reorderMedia(
        productId,
        persisted.map((i, idx) => ({
          id: i.mediaId!,
          sort_order: idx,
          is_primary: i.key === primaryKey,
          alt_text: i.alt.trim() || null,
        })),
      );
    } catch (err) {
      errors.push(`Could not save image order: ${errorMessage(err)}`);
    }
  }

  return { items, errors };
}

export type StockPostResult = { posted: number; pending: number; errors: string[] };

/** Opening stock / adjustments through the inventory adjustment service (the stock authority). */
export async function persistStock(options: {
  productId: number;
  rows: VariantRow[];
  warehouseId: number;
  variantIdForKey: (key: string) => number | null;
  batchKey: string;
}): Promise<StockPostResult> {
  const result: StockPostResult = { posted: 0, pending: 0, errors: [] };
  for (const row of options.rows) {
    const qty = Number(row.stockQty.trim() || "0");
    if (!Number.isInteger(qty) || qty === 0) continue;
    const variantId = options.variantIdForKey(row.key);
    if (variantId == null) {
      result.errors.push(`${row.sku}: variant was not saved, stock not posted.`);
      continue;
    }
    const opening = row.id == null;
    try {
      const res = await createAdjustment({
        warehouse_id: options.warehouseId,
        product_variant_id: variantId,
        quantity_delta: qty,
        reason_code: opening ? "opening_stock" : "manual_adjustment",
        notes: `Product editor (${opening ? "opening stock" : "adjustment"}) · product #${options.productId}`,
        idempotency_key: `pe-${options.batchKey}-${variantId}`,
      });
      if (res.data?.status === "pending_approval") result.pending += 1;
      else result.posted += 1;
    } catch (err) {
      result.errors.push(`${row.sku}: ${errorMessage(err)}`);
    }
  }
  return result;
}
