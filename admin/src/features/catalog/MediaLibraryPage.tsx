import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Drawer } from "@/components/ui/Drawer";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  deleteMedia,
  listCatalogMedia,
  listProducts,
  updateCatalogMedia,
  uploadMedia,
  type CatalogMedia,
  type CatalogProduct,
} from "@/services/catalog";

function formatBytes(bytes?: number | null): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(2)} MB`;
}

export function MediaLibraryPage() {
  const { pushToast } = useUi();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<CatalogMedia[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [mime, setMime] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");

  const [productId, setProductId] = useState("");
  const [uploadAlt, setUploadAlt] = useState("");
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [busy, setBusy] = useState(false);

  const [inspecting, setInspecting] = useState<CatalogMedia | null>(null);
  const [editAlt, setEditAlt] = useState("");
  const [editPrimary, setEditPrimary] = useState(false);
  const [deleting, setDeleting] = useState<CatalogMedia | null>(null);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), per_page: "24" };
      if (q) params.q = q;
      if (mime) params.mime = mime;
      const res = await listCatalogMedia(params);
      const p = unwrapPaginator<CatalogMedia>(res);
      setItems(p.rows);
      setMeta(p.meta);
    } catch (err) {
      pushToast({ title: "Media load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [mime, page, pushToast, q]);

  useEffect(() => {
    void Promise.resolve().then(() => loadMedia());
  }, [loadMedia]);

  useEffect(() => {
    void listProducts({ per_page: "100" })
      .then((res) => setProducts(unwrapList<CatalogProduct>(res.data)))
      .catch(() => undefined);
  }, []);

  async function onUpload(file: File | null) {
    if (!file || !productId) {
      pushToast({ title: "Select a target product first", tone: "error" });
      return;
    }
    setBusy(true);
    try {
      await uploadMedia(productId, file, { altText: uploadAlt || undefined });
      pushToast({ title: "Media uploaded", tone: "success" });
      setUploadAlt("");
      await loadMedia();
    } catch (err) {
      pushToast({ title: "Upload failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  function openInspector(m: CatalogMedia) {
    setInspecting(m);
    setEditAlt(m.alt_text ?? "");
    setEditPrimary(Boolean(m.is_primary));
  }

  function copyUrl(url?: string) {
    if (!url) return;
    void navigator.clipboard
      ?.writeText(url)
      .then(() => pushToast({ title: "URL copied", tone: "success" }))
      .catch(() => pushToast({ title: "Copy failed", tone: "error" }));
  }

  const listCols: Column<CatalogMedia>[] = [
    {
      id: "thumb",
      header: "Asset",
      cell: (m) => (
        <div className="flex items-center gap-3">
          {m.url || m.path ? (
            <img
              src={m.url ?? m.path}
              alt={m.alt_text ?? m.original_filename ?? "Product media"}
              loading="lazy"
              className="h-10 w-10 rounded object-cover"
            />
          ) : (
            <div className="h-10 w-10 rounded bg-[var(--color-surface-low)]" />
          )}
          <div>
            <p className="font-medium">{m.original_filename ?? `Media #${m.id}`}</p>
            <p className="text-xs text-muted">{m.alt_text ?? "No alt text"}</p>
          </div>
        </div>
      ),
    },
    {
      id: "product",
      header: "Product",
      cell: (m) =>
        m.product ? (
          <Link className="text-[var(--color-ai-violet)] hover:underline" to={`/commerce/catalog/products/${m.product.id}`}>
            {m.product.name}
          </Link>
        ) : (
          `#${m.product_id ?? "—"}`
        ),
    },
    { id: "mime", header: "Type", cell: (m) => m.mime ?? m.kind ?? "image" },
    { id: "size", header: "Size", cell: (m) => formatBytes(m.size_bytes) },
    {
      id: "primary",
      header: "Role",
      cell: (m) => (m.is_primary ? <Badge tone="success">Primary</Badge> : <Badge tone="neutral">Gallery</Badge>),
    },
    {
      id: "act",
      header: "Actions",
      cell: (m) => (
        <div className="flex gap-1.5">
          <Button variant="secondary" className="!px-2 !py-1 text-xs" onClick={() => openInspector(m)}>
            Inspect
          </Button>
          <Button variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => copyUrl(m.url ?? m.path)}>
            Copy URL
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Catalog", to: "/commerce/catalog/products" }, { label: "Media" }]}
        title="Product media library"
        description="Server-paginated catalog asset directory with metadata editing, copyable URLs, and safe deletion."
        actions={
          <div className="flex gap-2">
            <Button variant={view === "grid" ? "primary" : "secondary"} onClick={() => setView("grid")}>
              Grid
            </Button>
            <Button variant={view === "list" ? "primary" : "secondary"} onClick={() => setView("list")}>
              List
            </Button>
          </div>
        }
      />

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-4">
        <SearchInput
          value={q}
          onChange={(e) => {
            setPage(1);
            setQ(e.target.value);
          }}
          placeholder="Search filename, alt text, product…"
        />
        <Select
          label="File type"
          value={mime}
          onChange={(e) => {
            setPage(1);
            setMime(e.target.value);
          }}
        >
          <option value="">All types</option>
          <option value="image/jpeg">JPEG</option>
          <option value="image/png">PNG</option>
          <option value="image/webp">WebP</option>
        </Select>
        <Select
          label="Upload target product"
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
        >
          <option value="">Select product to upload…</option>
          {products.map((p) => (
            <option key={p.id} value={String(p.id)}>
              {p.name}
            </option>
          ))}
        </Select>
        <div className="flex flex-col gap-1.5">
          <Input
            label="Alt text (optional)"
            value={uploadAlt}
            onChange={(e) => setUploadAlt(e.target.value)}
            placeholder="Describe image"
          />
          <input
            type="file"
            accept="image/*"
            disabled={busy || !productId}
            onChange={(e) => void onUpload(e.target.files?.[0] ?? null)}
          />
        </div>
      </div>

      {loading ? (
        <div className="surface-panel p-6">
          <Spinner label="Loading media library…" />
        </div>
      ) : view === "list" ? (
        <DataTable
          columns={listCols}
          rows={items}
          rowKey={(m) => m.id}
          server={
            meta
              ? {
                  page: meta.current_page,
                  pageCount: meta.last_page,
                  total: meta.total,
                  pageSize: meta.per_page,
                  onPageChange: setPage,
                }
              : undefined
          }
          emptyTitle="No catalog media found"
        />
      ) : (
        <>
          {items.length === 0 ? (
            <p className="surface-panel p-6 text-center text-sm text-muted">No product media matched your filters.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((m) => (
                <article
                  key={m.id}
                  className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white"
                >
                  {m.url || m.path ? (
                    <img
                      src={m.url ?? m.path}
                      alt={m.alt_text ?? m.original_filename ?? "Product media"}
                      loading="lazy"
                      className="aspect-square w-full cursor-pointer object-cover"
                      onClick={() => openInspector(m)}
                    />
                  ) : (
                    <div className="flex aspect-square items-center justify-center bg-[var(--color-surface-low)] text-xs text-muted">
                      No preview
                    </div>
                  )}
                  <div className="space-y-2 p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">
                        {m.original_filename ?? `Media #${m.id}`}
                      </span>
                      {m.is_primary ? <Badge tone="success">Primary</Badge> : null}
                    </div>
                    {m.product ? (
                      <Link
                        className="block truncate text-xs text-[var(--color-ai-violet)] hover:underline"
                        to={`/commerce/catalog/products/${m.product.id}`}
                      >
                        {m.product.name}
                      </Link>
                    ) : null}
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        variant="secondary"
                        className="flex-1 !px-2 !py-1 text-xs"
                        onClick={() => openInspector(m)}
                      >
                        Edit metadata
                      </Button>
                      <Button
                        variant="ghost"
                        className="!px-2 !py-1 text-xs"
                        onClick={() => copyUrl(m.url ?? m.path)}
                      >
                        Copy URL
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
          {meta && meta.last_page > 1 ? (
            <Pagination
              page={meta.current_page}
              pageCount={meta.last_page}
              total={meta.total}
              pageSize={meta.per_page}
              onPageChange={setPage}
            />
          ) : null}
        </>
      )}

      <Drawer
        open={inspecting != null}
        onClose={() => setInspecting(null)}
        title={inspecting ? inspecting.original_filename ?? `Media #${inspecting.id}` : "Media Inspector"}
      >
        {inspecting ? (
          <div className="space-y-4 text-sm">
            {inspecting.url || inspecting.path ? (
              <img
                src={inspecting.url ?? inspecting.path}
                alt={inspecting.alt_text ?? ""}
                className="max-h-64 w-full rounded-[var(--radius-md)] object-contain bg-[var(--color-surface-low)]"
              />
            ) : null}
            <dl className="grid grid-cols-2 gap-2 text-xs rounded-[var(--radius-md)] bg-[var(--color-surface-low)] p-3">
              <div>
                <dt className="text-muted">MIME</dt>
                <dd className="font-medium">{inspecting.mime ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Size</dt>
                <dd className="font-medium">{formatBytes(inspecting.size_bytes)}</dd>
              </div>
              <div>
                <dt className="text-muted">Dimensions</dt>
                <dd className="font-medium">
                  {inspecting.width && inspecting.height ? `${inspecting.width} × ${inspecting.height}` : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Product</dt>
                <dd className="font-medium">{inspecting.product?.name ?? `#${inspecting.product_id}`}</dd>
              </div>
            </dl>
            <Input
              label="Alt text (accessibility & SEO)"
              value={editAlt}
              onChange={(e) => setEditAlt(e.target.value)}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editPrimary}
                onChange={(e) => setEditPrimary(e.target.checked)}
              />
              Set as primary product image
            </label>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => {
                  const id = inspecting.id;
                  void updateCatalogMedia(id, { alt_text: editAlt, is_primary: editPrimary })
                    .then((res) => {
                      setInspecting(res.data);
                      pushToast({ title: "Media metadata updated", tone: "success" });
                      return loadMedia();
                    })
                    .catch((err) =>
                      pushToast({ title: "Update failed", description: errorMessage(err), tone: "error" }),
                    );
                }}
              >
                Save metadata
              </Button>
              <Button variant="secondary" onClick={() => copyUrl(inspecting.url ?? inspecting.path)}>
                Copy URL
              </Button>
              <Button variant="danger" onClick={() => setDeleting(inspecting)}>
                Delete
              </Button>
            </div>
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={deleting != null}
        title="Delete product media?"
        message={`Remove ${deleting?.original_filename ?? `#${deleting?.id}`} from product gallery?`}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          const m = deleting;
          setDeleting(null);
          setInspecting(null);
          void deleteMedia(m.product_id ?? m.product?.id ?? 0, m.id)
            .then(() => {
              pushToast({ title: "Media deleted", tone: "success" });
              return loadMedia();
            })
            .catch((err) =>
              pushToast({ title: "Delete failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
