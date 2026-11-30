import type { PickedMedia } from "@/components/media/AdminMediaPicker";
import { validateImageFile } from "@/components/media/mediaUtils";

export type GalleryItemStatus = "idle" | "uploading" | "error";

/**
 * One image slot in a staged gallery. `existing` rows are persisted product media;
 * `file` and `library` rows are staged in the browser and persisted on save.
 */
export type GalleryItem = {
  key: string;
  kind: "existing" | "file" | "library";
  mediaId?: number;
  file?: File;
  library?: PickedMedia;
  previewUrl: string | null;
  alt: string;
  isPrimary: boolean;
  /** Variant this image belongs to: persisted id as string, or a draft variant key. */
  variantKey: string | null;
  status: GalleryItemStatus;
  progress?: number;
  error?: string | null;
};

let seq = 0;
export function nextGalleryKey(prefix = "img"): string {
  seq += 1;
  return `${prefix}-${Date.now().toString(36)}-${seq}`;
}

export function stageFiles(
  files: File[],
  createUrl: (file: File) => string,
  options: { variantKey?: string | null; primary?: boolean } = {},
): { items: GalleryItem[]; errors: string[] } {
  const items: GalleryItem[] = [];
  const errors: string[] = [];
  for (const file of files) {
    const check = validateImageFile(file);
    if (!check.ok) {
      errors.push(check.error);
      continue;
    }
    items.push({
      key: nextGalleryKey("file"),
      kind: "file",
      file,
      previewUrl: createUrl(file),
      alt: "",
      isPrimary: Boolean(options.primary) && items.length === 0,
      variantKey: options.variantKey ?? null,
      status: "idle",
    });
  }
  return { items, errors };
}

export function stageLibrary(
  picked: PickedMedia[],
  options: { variantKey?: string | null; primary?: boolean } = {},
): GalleryItem[] {
  return picked.map((p, i) => ({
    key: nextGalleryKey("lib"),
    kind: "library",
    library: p,
    previewUrl: p.url,
    alt: p.alt ?? "",
    isPrimary: Boolean(options.primary) && i === 0,
    variantKey: options.variantKey ?? null,
    status: "idle",
  }));
}

/** Guarantees exactly one primary image when the gallery is non-empty. */
export function normalizePrimary(items: GalleryItem[]): GalleryItem[] {
  if (items.length === 0) return items;
  const primaryIndex = items.findIndex((i) => i.isPrimary);
  const idx = primaryIndex === -1 ? 0 : primaryIndex;
  return items.map((item, i) => (item.isPrimary === (i === idx) ? item : { ...item, isPrimary: i === idx }));
}

export function setPrimary(items: GalleryItem[], key: string): GalleryItem[] {
  return items.map((i) => ({ ...i, isPrimary: i.key === key }));
}

export function isStaged(item: GalleryItem): boolean {
  return item.kind !== "existing";
}
