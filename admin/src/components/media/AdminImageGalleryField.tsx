import { useRef, useState, type ReactNode } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/Button";
import { AdminMediaPicker, type MediaSource } from "@/components/media/AdminMediaPicker";
import {
  normalizePrimary,
  setPrimary,
  stageFiles,
  stageLibrary,
  type GalleryItem,
} from "@/components/media/galleryModel";
import { IMAGE_ACCEPT } from "@/components/media/mediaUtils";

function SortableTile({
  item,
  index,
  showPrimary,
  disabled,
  onAlt,
  onPrimary,
  onRemove,
  onRetry,
  extra,
}: {
  item: GalleryItem;
  index: number;
  showPrimary: boolean;
  disabled?: boolean;
  onAlt: (alt: string) => void;
  onPrimary: () => void;
  onRemove: () => void;
  onRetry?: () => void;
  extra?: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.key,
    disabled,
  });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`surface-panel flex flex-col gap-2 p-2 ${isDragging ? "z-10 opacity-80 shadow-lg" : ""}`}
      data-testid="gallery-item"
    >
      <div className="relative">
        {item.previewUrl ? (
          <img
            src={item.previewUrl}
            alt={item.alt || `Gallery image ${index + 1}`}
            className="aspect-square w-full rounded bg-[var(--color-surface-low)] object-cover"
          />
        ) : (
          <div className="aspect-square w-full rounded bg-[var(--color-surface-low)]" />
        )}
        <button
          type="button"
          className="absolute left-1 top-1 cursor-grab rounded bg-white/90 px-1.5 py-0.5 text-xs shadow active:cursor-grabbing"
          aria-label={`Reorder image ${index + 1}`}
          {...attributes}
          {...listeners}
        >
          ⋮⋮
        </button>
        <div className="absolute right-1 top-1 flex flex-col items-end gap-1">
          {showPrimary && item.isPrimary ? (
            <span className="rounded bg-[var(--color-primary)] px-1.5 py-0.5 text-[10px] font-semibold text-white">Thumbnail</span>
          ) : null}
          {item.kind !== "existing" ? (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">Not saved</span>
          ) : null}
        </div>
        {item.status === "uploading" ? (
          <div className="absolute inset-x-1 bottom-1 rounded bg-white/90 p-1" role="status">
            <div className="h-1.5 overflow-hidden rounded bg-[var(--color-border)]">
              <div className="h-full bg-[var(--color-primary)]" style={{ width: `${item.progress ?? 0}%` }} />
            </div>
          </div>
        ) : null}
      </div>
      {item.status === "error" ? (
        <div role="alert" className="flex items-center justify-between gap-1 text-[11px] text-[var(--color-danger)]">
          <span className="line-clamp-2">{item.error ?? "Upload failed"}</span>
          {onRetry ? (
            <button type="button" className="shrink-0 font-semibold underline" onClick={onRetry}>
              Retry
            </button>
          ) : null}
        </div>
      ) : null}
      <input
        aria-label={`Alt text for image ${index + 1}`}
        className="w-full rounded border border-[var(--color-border)] px-2 py-1 text-xs"
        placeholder="Alt text (describe the image)"
        value={item.alt}
        maxLength={255}
        disabled={disabled}
        onChange={(e) => onAlt(e.target.value)}
      />
      {extra}
      <div className="flex flex-wrap gap-1">
        {showPrimary && !item.isPrimary ? (
          <Button size="sm" variant="secondary" disabled={disabled} onClick={onPrimary}>
            Set thumbnail
          </Button>
        ) : null}
        <Button size="sm" variant="ghost" className="text-[var(--color-danger)]" disabled={disabled} onClick={onRemove}>
          Remove
        </Button>
      </div>
    </li>
  );
}

/**
 * Staged multi-image gallery: multiple upload, Media Library selection, drag reorder,
 * alt text, thumbnail selection and per-item upload status. Persistence is the parent's job.
 */
export function AdminImageGalleryField({
  label = "Gallery",
  hint,
  items,
  onChange,
  onRemove,
  onRetry,
  createUrl,
  maxItems = 20,
  showPrimary = true,
  librarySources = ["catalog", "cms"],
  disabled,
  renderItemExtra,
}: {
  label?: string;
  hint?: string;
  items: GalleryItem[];
  onChange: (next: GalleryItem[]) => void;
  onRemove?: (item: GalleryItem) => void;
  onRetry?: (item: GalleryItem) => void;
  createUrl: (file: File) => string;
  maxItems?: number;
  showPrimary?: boolean;
  librarySources?: MediaSource[];
  disabled?: boolean;
  renderItemExtra?: (item: GalleryItem) => ReactNode;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const remaining = Math.max(0, maxItems - items.length);

  function addFiles(files: File[]) {
    const limited = files.slice(0, remaining);
    const overflow = files.length - limited.length;
    const { items: staged, errors: errs } = stageFiles(limited, createUrl);
    if (overflow > 0) errs.push(`Only ${maxItems} images are allowed; ${overflow} file(s) skipped.`);
    setErrors(errs);
    if (staged.length) onChange(showPrimary ? normalizePrimary([...items, ...staged]) : [...items, ...staged]);
  }

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = items.findIndex((i) => i.key === active.id);
    const to = items.findIndex((i) => i.key === over.id);
    if (from < 0 || to < 0) return;
    onChange(arrayMove(items, from, to));
  }

  function remove(item: GalleryItem) {
    const next = items.filter((i) => i.key !== item.key);
    onChange(showPrimary ? normalizePrimary(next) : next);
    onRemove?.(item);
  }

  return (
    <div className="space-y-2" data-testid="admin-image-gallery-field">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-sm font-medium">{label}</span>
          <span className="ml-2 text-xs text-muted">
            {items.length}/{maxItems}
          </span>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" disabled={disabled || remaining === 0} onClick={() => fileRef.current?.click()}>
            Upload images
          </Button>
          <Button size="sm" variant="secondary" disabled={disabled || remaining === 0} onClick={() => setPickerOpen(true)}>
            Media library
          </Button>
        </div>
      </div>
      <input
        ref={fileRef}
        type="file"
        multiple
        accept={IMAGE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-label={`Upload ${label} images`}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (files.length) addFiles(files);
        }}
      />

      {errors.length ? (
        <ul role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          {errors.map((err) => (
            <li key={err}>{err}</li>
          ))}
        </ul>
      ) : null}

      <div
        className={`rounded-[var(--radius-md)] border border-dashed p-2 ${
          dragOver ? "border-[var(--color-primary)] bg-[var(--color-primary)]/5" : "border-[var(--color-border)]"
        }`}
        onDragOver={(e) => {
          if (disabled || !e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          if (!e.dataTransfer.files?.length) return;
          e.preventDefault();
          setDragOver(false);
          if (!disabled) addFiles(Array.from(e.dataTransfer.files));
        }}
      >
        {items.length === 0 ? (
          <button
            type="button"
            disabled={disabled}
            className="flex w-full flex-col items-center justify-center gap-1 py-8 text-xs text-muted"
            onClick={() => fileRef.current?.click()}
          >
            <span className="text-sm font-semibold text-[var(--color-text-primary)]">Drop images here or click to upload</span>
            <span>Select several files at once · JPEG, PNG or WebP · max 5MB each</span>
          </button>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={items.map((i) => i.key)} strategy={rectSortingStrategy}>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                {items.map((item, index) => (
                  <SortableTile
                    key={item.key}
                    item={item}
                    index={index}
                    showPrimary={showPrimary}
                    disabled={disabled}
                    onAlt={(alt) => onChange(items.map((i) => (i.key === item.key ? { ...i, alt } : i)))}
                    onPrimary={() => onChange(setPrimary(items, item.key))}
                    onRemove={() => remove(item)}
                    onRetry={onRetry ? () => onRetry(item) : undefined}
                    extra={renderItemExtra?.(item)}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        )}
      </div>
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}

      <AdminMediaPicker
        open={pickerOpen}
        multiple
        sources={librarySources}
        title="Add images from library"
        onClose={() => setPickerOpen(false)}
        onSelect={(picked) => {
          const staged = stageLibrary(picked.slice(0, remaining));
          if (staged.length) onChange(showPrimary ? normalizePrimary([...items, ...staged]) : [...items, ...staged]);
        }}
      />
    </div>
  );
}
