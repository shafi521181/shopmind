import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { SearchInput } from "@/components/ui/SearchInput";
import { Spinner } from "@/components/ui/Spinner";
import { IMAGE_ACCEPT, validateImageFile } from "@/components/media/mediaUtils";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { listCatalogMedia, type CatalogMedia } from "@/services/catalog";
import { listCmsMedia, uploadCmsMedia, type CmsMediaAsset } from "@/services/cms";

export type MediaSource = "cms" | "catalog";

export type PickedMedia = {
  source: MediaSource;
  id: number;
  path: string;
  url: string | null;
  alt: string | null;
  filename: string | null;
};

function fromCms(a: CmsMediaAsset): PickedMedia {
  return { source: "cms", id: a.id, path: a.path, url: a.url ?? null, alt: a.alt_text ?? null, filename: a.filename };
}

function fromCatalog(m: CatalogMedia): PickedMedia {
  return {
    source: "catalog",
    id: m.id,
    path: m.path ?? "",
    url: m.url ?? null,
    alt: m.alt_text ?? null,
    filename: m.original_filename ?? m.product?.name ?? null,
  };
}

const SOURCE_LABEL: Record<MediaSource, string> = {
  cms: "Media library",
  catalog: "Product images",
};

/**
 * Shared Media Library picker for every admin image field.
 * Selecting media never moves or deletes the source asset.
 */
export function AdminMediaPicker({
  open,
  onClose,
  onSelect,
  multiple = false,
  sources = ["cms", "catalog"],
  title = "Select image",
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (items: PickedMedia[]) => void;
  multiple?: boolean;
  sources?: MediaSource[];
  title?: string;
}) {
  const [source, setSource] = useState<MediaSource>(sources[0] ?? "cms");
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<PickedMedia[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<PickedMedia[]>([]);
  const [uploadPct, setUploadPct] = useState<number | null>(null);

  const load = useCallback(async (src: MediaSource, query: string) => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = { per_page: "48" };
      if (query.trim()) params.q = query.trim();
      if (src === "cms") {
        const res = await listCmsMedia(params);
        setRows(
          unwrapList<CmsMediaAsset>(res.data)
            .filter((a) => !a.mime || a.mime.startsWith("image/"))
            .map(fromCms),
        );
      } else {
        const res = await listCatalogMedia(params);
        setRows(unwrapList<CatalogMedia>(res.data).map(fromCatalog));
      }
    } catch (err) {
      setRows([]);
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void Promise.resolve().then(() => {
      setSelected([]);
      return load(source, q);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, source]);

  function toggle(item: PickedMedia) {
    if (!multiple) {
      onSelect([item]);
      onClose();
      return;
    }
    setSelected((prev) =>
      prev.some((p) => p.source === item.source && p.id === item.id)
        ? prev.filter((p) => !(p.source === item.source && p.id === item.id))
        : [...prev, item],
    );
  }

  async function onUpload(file: File) {
    const check = validateImageFile(file);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    setUploadPct(0);
    try {
      const res = await uploadCmsMedia(file, undefined, setUploadPct);
      const picked = fromCms(res.data);
      setRows((prev) => [picked, ...prev]);
      if (!multiple) {
        onSelect([picked]);
        onClose();
      } else {
        setSelected((prev) => [...prev, picked]);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploadPct(null);
    }
  }

  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      size="lg"
      footer={
        multiple ? (
          <>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              disabled={selected.length === 0}
              onClick={() => {
                onSelect(selected);
                onClose();
              }}
            >
              Add {selected.length || ""} selected
            </Button>
          </>
        ) : undefined
      }
    >
      <div className="space-y-3">
        {sources.length > 1 ? (
          <div role="tablist" aria-label="Media source" className="flex gap-1 rounded-md bg-[var(--color-surface-low)] p-1">
            {sources.map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={source === s}
                className={`flex-1 rounded px-3 py-1.5 text-xs font-semibold ${
                  source === s ? "bg-white shadow-sm" : "text-muted"
                }`}
                onClick={() => setSource(s)}
              >
                {SOURCE_LABEL[s]}
              </button>
            ))}
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-[200px] flex-1">
            <SearchInput
              id="admin-media-picker-search"
              aria-label="Search media"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void load(source, q);
                }
              }}
              placeholder="Search by filename, alt text or product"
            />
          </div>
          <Button variant="secondary" onClick={() => void load(source, q)}>
            Search
          </Button>
          {source === "cms" ? (
            <label className="inline-flex cursor-pointer items-center rounded-md border border-[var(--color-border)] px-3 py-2 text-sm font-medium">
              {uploadPct != null ? `Uploading ${uploadPct}%` : "Upload new"}
              <input
                type="file"
                accept={IMAGE_ACCEPT}
                className="sr-only"
                aria-label="Upload image to media library"
                disabled={uploadPct != null}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void onUpload(file);
                }}
              />
            </label>
          ) : null}
        </div>
        {error ? (
          <div role="alert" className="flex items-center justify-between gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            <span>{error}</span>
            <Button variant="ghost" className="!px-2 !py-0.5 text-xs" onClick={() => void load(source, q)}>
              Retry
            </Button>
          </div>
        ) : null}
        {loading ? (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        ) : rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">No images found in {SOURCE_LABEL[source].toLowerCase()}.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {rows.map((item) => {
              const isSelected = selected.some((p) => p.source === item.source && p.id === item.id);
              return (
                <li key={`${item.source}-${item.id}`}>
                  <button
                    type="button"
                    aria-pressed={multiple ? isSelected : undefined}
                    aria-label={`Select ${item.filename ?? item.alt ?? `image ${item.id}`}`}
                    className={`block w-full overflow-hidden rounded-md border text-left transition ${
                      isSelected
                        ? "border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]"
                        : "border-[var(--color-border)] hover:border-[var(--color-primary)]"
                    }`}
                    onClick={() => toggle(item)}
                  >
                    {item.url ? (
                      <img src={item.url} alt={item.alt ?? ""} className="aspect-square w-full bg-[var(--color-surface-low)] object-cover" loading="lazy" />
                    ) : (
                      <div className="aspect-square bg-[var(--color-surface-low)]" />
                    )}
                    <div className="truncate px-1.5 py-1 text-[11px]">{item.filename ?? item.alt ?? `#${item.id}`}</div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Modal>
  );
}
