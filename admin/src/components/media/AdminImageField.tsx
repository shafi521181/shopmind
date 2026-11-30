import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { AdminMediaPicker, type MediaSource } from "@/components/media/AdminMediaPicker";
import {
  IMAGE_ACCEPT,
  resolveMediaUrl,
  validateImageFile,
  validateImageReference,
} from "@/components/media/mediaUtils";
import { errorMessage } from "@/lib/errors";
import { uploadCmsMedia } from "@/services/cms";

/**
 * Single image field whose stored value is a URL/path string (category image, brand logo,
 * OG image, article hero, store logo). Upload goes to the shared Media Library; removing
 * the image only clears this field and never deletes the library asset.
 */
export function AdminImageField({
  label,
  value,
  onChange,
  hint,
  error,
  required,
  allowUrl = true,
  sources = ["cms"],
  aspect = "wide",
  disabled,
}: {
  label: string;
  value: string | null | undefined;
  onChange: (next: string | null) => void;
  hint?: string;
  error?: string;
  required?: boolean;
  allowUrl?: boolean;
  sources?: MediaSource[];
  aspect?: "square" | "wide";
  disabled?: boolean;
}) {
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [urlMode, setUrlMode] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);
  const [previewBroken, setPreviewBroken] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const preview = resolveMediaUrl(value);
  const busy = progress != null;

  async function upload(file: File) {
    const check = validateImageFile(file);
    if (!check.ok) {
      setLocalError(check.error);
      return;
    }
    setLocalError(null);
    setLastFile(file);
    setProgress(0);
    try {
      const res = await uploadCmsMedia(file, undefined, setProgress);
      setPreviewBroken(false);
      onChange(res.data.url || res.data.path);
      setLastFile(null);
    } catch (err) {
      setLocalError(`Upload failed: ${errorMessage(err)}`);
    } finally {
      setProgress(null);
    }
  }

  function applyUrl() {
    const check = validateImageReference(urlDraft);
    if (!check.ok) {
      setLocalError(check.error);
      return;
    }
    setLocalError(null);
    setPreviewBroken(false);
    onChange(urlDraft.trim());
    setUrlMode(false);
    setUrlDraft("");
  }

  const shownError = localError ?? error;
  const aspectClass = aspect === "square" ? "aspect-square max-w-[220px]" : "aspect-[16/9] max-w-[420px]";

  return (
    <div className="flex flex-col gap-1.5 text-sm" data-testid="admin-image-field">
      <span id={`${id}-label`} className="font-medium">
        {label}
        {required ? <span className="ml-0.5 text-[var(--color-danger)]">*</span> : null}
      </span>

      <div
        className={`relative w-full overflow-hidden rounded-[var(--radius-md)] border border-dashed ${
          dragOver ? "border-[var(--color-primary)] bg-[var(--color-primary)]/5" : "border-[var(--color-border)] bg-[var(--color-surface-low)]"
        } ${aspectClass}`}
        onDragOver={(e) => {
          if (disabled) return;
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const file = e.dataTransfer.files?.[0];
          if (file && !disabled) void upload(file);
        }}
      >
        {preview && !previewBroken ? (
          <img
            src={preview}
            alt={`${label} preview`}
            className="h-full w-full object-contain"
            onError={() => setPreviewBroken(true)}
          />
        ) : (
          <button
            type="button"
            disabled={disabled || busy}
            className="flex h-full w-full flex-col items-center justify-center gap-1 p-3 text-center text-xs text-muted"
            onClick={() => fileRef.current?.click()}
            aria-labelledby={`${id}-label`}
          >
            {preview && previewBroken ? (
              <span className="font-medium text-[var(--color-warning)]">Preview could not load this image</span>
            ) : (
              <>
                <span className="text-sm font-semibold text-[var(--color-text-primary)]">Drop image or click to upload</span>
                <span>JPEG, PNG or WebP · max 5MB</span>
              </>
            )}
          </button>
        )}
        {busy ? (
          <div className="absolute inset-x-0 bottom-0 bg-white/90 p-2" role="status" aria-live="polite">
            <div className="h-1.5 overflow-hidden rounded bg-[var(--color-border)]">
              <div className="h-full bg-[var(--color-primary)] transition-all" style={{ width: `${progress}%` }} />
            </div>
            <span className="mt-1 block text-[11px] text-muted">Uploading {progress}%</span>
          </div>
        ) : null}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept={IMAGE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-label={`Upload ${label}`}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void upload(file);
        }}
      />

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" disabled={disabled || busy} onClick={() => fileRef.current?.click()}>
          {value ? "Replace" : "Upload"}
        </Button>
        <Button size="sm" variant="secondary" disabled={disabled || busy} onClick={() => setPickerOpen(true)}>
          Media library
        </Button>
        {allowUrl ? (
          <Button size="sm" variant="ghost" disabled={disabled || busy} onClick={() => setUrlMode((v) => !v)}>
            {urlMode ? "Cancel URL" : "Use URL"}
          </Button>
        ) : null}
        {value ? (
          <Button
            size="sm"
            variant="ghost"
            disabled={disabled || busy}
            className="text-[var(--color-danger)]"
            onClick={() => {
              setPreviewBroken(false);
              onChange(null);
            }}
          >
            Remove
          </Button>
        ) : null}
      </div>

      {urlMode ? (
        <div className="flex gap-2">
          <input
            aria-label={`${label} URL`}
            className="flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3 py-1.5 text-sm"
            placeholder="https://cdn.example.com/image.webp"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyUrl();
              }
            }}
          />
          <Button size="sm" onClick={applyUrl}>
            Apply
          </Button>
        </div>
      ) : null}

      {value ? <p className="truncate text-[11px] text-muted" title={value}>{value}</p> : null}
      {shownError ? (
        <div role="alert" className="flex items-center gap-2 text-xs font-medium text-[var(--color-danger)]">
          <span>{shownError}</span>
          {lastFile && localError ? (
            <button type="button" className="underline" onClick={() => void upload(lastFile)}>
              Retry
            </button>
          ) : null}
        </div>
      ) : hint ? (
        <p className="text-xs text-muted">{hint}</p>
      ) : null}

      <AdminMediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        sources={sources}
        onSelect={(items) => {
          const picked = items[0];
          if (!picked) return;
          setLocalError(null);
          setPreviewBroken(false);
          onChange(picked.url || picked.path);
        }}
      />
    </div>
  );
}
