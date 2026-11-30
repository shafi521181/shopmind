import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { AdminImageGalleryField } from "@/components/media/AdminImageGalleryField";
import { AdminMediaPicker } from "@/components/media/AdminMediaPicker";
import { stageFiles, stageLibrary, type GalleryItem } from "@/components/media/galleryModel";
import { IMAGE_ACCEPT } from "@/components/media/mediaUtils";
import type { VariantRow } from "@/features/catalog/product-editor/model";

/**
 * Product thumbnail + gallery. The thumbnail is the primary product image; gallery order is
 * persisted as sort order. Images can be linked to a variant. Nothing is uploaded until save.
 */
export function ProductImagesSection({
  items,
  onChange,
  onRemove,
  onRetry,
  createUrl,
  variants,
  showVariantLinks,
}: {
  items: GalleryItem[];
  onChange: (next: GalleryItem[]) => void;
  onRemove: (item: GalleryItem) => void;
  onRetry?: (item: GalleryItem) => void;
  createUrl: (file: File) => string;
  variants: VariantRow[];
  showVariantLinks: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const primary = items.find((i) => i.isPrimary) ?? null;
  const gallery = items.filter((i) => i !== primary);

  function replaceThumbnail(next: GalleryItem) {
    if (primary) onRemove(primary);
    onChange([{ ...next, isPrimary: true }, ...gallery.map((g) => ({ ...g, isPrimary: false }))]);
  }

  function promote(item: GalleryItem) {
    const rest = items.filter((i) => i.key !== item.key).map((i) => ({ ...i, isPrimary: false }));
    onChange([{ ...item, isPrimary: true }, ...rest]);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]" data-testid="product-images-section">
      <div className="space-y-2">
        <span className="text-sm font-medium">Thumbnail</span>
        <div className="relative aspect-square w-full overflow-hidden rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface-low)]">
          {primary?.previewUrl ? (
            <img src={primary.previewUrl} alt={primary.alt || "Product thumbnail"} className="h-full w-full object-cover" data-testid="thumbnail-preview" />
          ) : (
            <button
              type="button"
              className="flex h-full w-full flex-col items-center justify-center gap-1 p-3 text-center text-xs text-muted"
              onClick={() => fileRef.current?.click()}
            >
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">Upload thumbnail</span>
              <span>Square image recommended · JPEG, PNG or WebP · max 5MB</span>
            </button>
          )}
          {primary && primary.kind !== "existing" ? (
            <span className="absolute right-1 top-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">Not saved</span>
          ) : null}
          {primary?.status === "uploading" ? (
            <div className="absolute inset-x-1 bottom-1 rounded bg-white/90 p-1" role="status">
              <div className="h-1.5 overflow-hidden rounded bg-[var(--color-border)]">
                <div className="h-full bg-[var(--color-primary)]" style={{ width: `${primary.progress ?? 0}%` }} />
              </div>
            </div>
          ) : null}
        </div>
        {primary?.status === "error" ? (
          <div role="alert" className="flex items-center gap-2 text-xs text-[var(--color-danger)]">
            <span>{primary.error ?? "Upload failed"}</span>
            {onRetry ? (
              <button type="button" className="font-semibold underline" onClick={() => onRetry(primary)}>
                Retry
              </button>
            ) : null}
          </div>
        ) : null}
        <input
          ref={fileRef}
          type="file"
          accept={IMAGE_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-label="Upload thumbnail image"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            const { items: staged, errors: errs } = stageFiles([file], createUrl, { primary: true });
            setErrors(errs);
            if (staged[0]) replaceThumbnail(staged[0]);
          }}
        />
        {primary ? (
          <input
            aria-label="Thumbnail alt text"
            className="w-full rounded border border-[var(--color-border)] px-2 py-1 text-xs"
            placeholder="Alt text"
            maxLength={255}
            value={primary.alt}
            onChange={(e) => onChange(items.map((i) => (i.key === primary.key ? { ...i, alt: e.target.value } : i)))}
          />
        ) : null}
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
            {primary ? "Replace" : "Upload"}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setPickerOpen(true)}>
            Media library
          </Button>
          {primary ? (
            <Button
              size="sm"
              variant="ghost"
              className="text-[var(--color-danger)]"
              onClick={() => {
                onRemove(primary);
                const rest = gallery.map((g, i) => ({ ...g, isPrimary: i === 0 }));
                onChange(rest);
              }}
            >
              Remove
            </Button>
          ) : null}
        </div>
        {errors.length ? (
          <p role="alert" className="text-xs text-[var(--color-danger)]">{errors.join(" ")}</p>
        ) : null}
        {!primary && gallery.length === 0 ? null : !primary ? (
          <p className="text-xs text-muted">The first gallery image is used when no thumbnail is set.</p>
        ) : null}
      </div>

      <AdminImageGalleryField
        label="Gallery images"
        hint="Drag to reorder. Order here is the order shoppers see after the thumbnail."
        items={gallery}
        showPrimary={false}
        createUrl={createUrl}
        maxItems={19}
        onRetry={onRetry}
        onRemove={onRemove}
        onChange={(next) => {
          const merged = primary ? [primary, ...next.map((n) => ({ ...n, isPrimary: false }))] : next.map((n, i) => ({ ...n, isPrimary: i === 0 }));
          onChange(merged);
        }}
        renderItemExtra={(item) => (
          <div className="space-y-1">
            {showVariantLinks && variants.length > 0 ? (
              <select
                aria-label="Linked variant"
                className="w-full rounded border border-[var(--color-border)] bg-white px-1.5 py-1 text-[11px]"
                value={item.variantKey ?? ""}
                onChange={(e) =>
                  onChange(items.map((i) => (i.key === item.key ? { ...i, variantKey: e.target.value || null } : i)))
                }
              >
                <option value="">All variants</option>
                {variants.map((v) => (
                  <option key={v.key} value={v.key}>
                    {v.name || v.sku || "Unnamed variant"}
                  </option>
                ))}
              </select>
            ) : null}
            <Button size="sm" variant="secondary" className="w-full" onClick={() => promote(item)}>
              Use as thumbnail
            </Button>
          </div>
        )}
      />

      <AdminMediaPicker
        open={pickerOpen}
        sources={["catalog", "cms"]}
        title="Choose thumbnail"
        onClose={() => setPickerOpen(false)}
        onSelect={(picked) => {
          const staged = stageLibrary(picked.slice(0, 1), { primary: true });
          if (staged[0]) replaceThumbnail(staged[0]);
        }}
      />
    </div>
  );
}

/** Pick, upload or unlink the image shown for one variant. */
export function VariantImageModal({
  open,
  row,
  items,
  onChange,
  createUrl,
  onClose,
}: {
  open: boolean;
  row: VariantRow | null;
  items: GalleryItem[];
  onChange: (next: GalleryItem[]) => void;
  createUrl: (file: File) => string;
  onClose: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  if (!row) return null;
  const linked = items.find((i) => i.variantKey === row.key) ?? null;

  function link(key: string | null) {
    onChange(
      items.map((i) => {
        if (i.key === key) return { ...i, variantKey: row!.key };
        if (i.variantKey === row!.key) return { ...i, variantKey: null };
        return i;
      }),
    );
  }

  return (
    <Modal open={open} title={`Image for ${row.name || row.sku || "variant"}`} onClose={onClose} size="lg">
      <div className="space-y-3">
        <p className="text-sm text-muted">
          Choose one of this product&apos;s images or upload a new one. The image is saved with the product.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => fileRef.current?.click()}>
            Upload new image
          </Button>
          {linked ? (
            <Button size="sm" variant="ghost" onClick={() => link(null)}>
              Unlink current image
            </Button>
          ) : null}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept={IMAGE_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-label="Upload variant image"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            const { items: staged, errors } = stageFiles([file], createUrl, { variantKey: row.key });
            setError(errors[0] ?? null);
            if (staged[0]) {
              const cleared = items.map((i) => (i.variantKey === row.key ? { ...i, variantKey: null } : i));
              onChange([...cleared, { ...staged[0], isPrimary: cleared.length === 0 }]);
              onClose();
            }
          }}
        />
        {error ? <p role="alert" className="text-xs text-[var(--color-danger)]">{error}</p> : null}
        {items.length === 0 ? (
          <p className="text-sm text-muted">This product has no images yet.</p>
        ) : (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {items.map((i) => (
              <li key={i.key}>
                <button
                  type="button"
                  aria-pressed={i.variantKey === row.key}
                  className={`block w-full overflow-hidden rounded border ${
                    i.variantKey === row.key ? "border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]" : "border-[var(--color-border)]"
                  }`}
                  onClick={() => {
                    link(i.key);
                    onClose();
                  }}
                >
                  {i.previewUrl ? <img src={i.previewUrl} alt={i.alt} className="aspect-square w-full object-cover" /> : <div className="aspect-square" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
