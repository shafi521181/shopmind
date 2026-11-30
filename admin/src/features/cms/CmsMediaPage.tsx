import { useCallback, useEffect, useState } from "react";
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
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  deleteCmsMedia,
  listCmsMedia,
  updateCmsMedia,
  uploadCmsMedia,
  type CmsMediaAsset,
} from "@/services/cms";

function formatBytes(bytes?: number | null): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(2)} MB`;
}

export function CmsMediaPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("cms.manage");

  const [rows, setRows] = useState<CmsMediaAsset[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [mime, setMime] = useState("");
  const [inUse, setInUse] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [alt, setAlt] = useState("");
  const [loading, setLoading] = useState(true);

  const [inspecting, setInspecting] = useState<CmsMediaAsset | null>(null);
  const [editAlt, setEditAlt] = useState("");
  const [deleting, setDeleting] = useState<CmsMediaAsset | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), per_page: "24" };
      if (q) params.q = q;
      if (mime) params.mime = mime;
      if (inUse) params.in_use = inUse;
      const res = await listCmsMedia(params);
      const p = unwrapPaginator<CmsMediaAsset>(res);
      setRows(p.rows);
      setMeta(p.meta);
    } catch (err) {
      pushToast({ title: "Media load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [inUse, mime, page, pushToast, q]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  function openInspector(m: CmsMediaAsset) {
    setInspecting(m);
    setEditAlt(m.alt_text ?? "");
  }

  function copyUrl(url?: string) {
    if (!url) return;
    void navigator.clipboard
      ?.writeText(url)
      .then(() => pushToast({ title: "URL copied", tone: "success" }))
      .catch(() => pushToast({ title: "Copy failed", tone: "error" }));
  }

  const listCols: Column<CmsMediaAsset>[] = [
    {
      id: "file",
      header: "Asset",
      cell: (m) => (
        <div className="flex items-center gap-3">
          {m.url ? (
            <img src={m.url} alt={m.alt_text ?? m.filename} loading="lazy" className="h-10 w-14 rounded object-cover" />
          ) : (
            <div className="h-10 w-14 rounded bg-[var(--color-surface-low)]" />
          )}
          <div>
            <p className="font-medium">{m.filename}</p>
            <p className="text-xs text-muted">{m.alt_text ?? "Missing alt text"}</p>
          </div>
        </div>
      ),
    },
    { id: "mime", header: "MIME", cell: (m) => m.mime ?? "—" },
    { id: "size", header: "Size", cell: (m) => formatBytes(m.size_bytes) },
    {
      id: "usage",
      header: "Usage refs",
      cell: (m) =>
        (m.usages_count ?? 0) > 0 ? (
          <Badge tone="success">{m.usages_count} reference(s)</Badge>
        ) : (
          <Badge tone="neutral">Unused</Badge>
        ),
    },
    {
      id: "act",
      header: "Actions",
      cell: (m) => (
        <div className="flex gap-1.5">
          <Button variant="secondary" className="!px-2 !py-1 text-xs" onClick={() => openInspector(m)}>
            Inspect
          </Button>
          <Button variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => copyUrl(m.url)}>
            Copy URL
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Content", to: "/content/cms" }, { label: "Media" }]}
        title="CMS media library"
        description="Editorial assets with usage tracking. Assets referenced by published pages or articles are protected from accidental deletion."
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

      <div className="surface-panel flex flex-wrap items-end gap-3 p-4">
        <SearchInput
          value={q}
          onChange={(e) => {
            setPage(1);
            setQ(e.target.value);
          }}
          placeholder="Search filename or alt…"
        />
        <Select
          label="Type"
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
          label="Usage"
          value={inUse}
          onChange={(e) => {
            setPage(1);
            setInUse(e.target.value);
          }}
        >
          <option value="">All assets</option>
          <option value="used">Referenced only</option>
          <option value="unused">Unused only</option>
        </Select>
        {canManage ? (
          <>
            <Input
              label="Alt text for upload"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              placeholder="Descriptive alt text"
            />
            <label className="block text-xs">
              <span className="mb-1 block font-medium">Upload asset</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  void uploadCmsMedia(file, alt)
                    .then(() => {
                      pushToast({ title: "Uploaded", tone: "success" });
                      setAlt("");
                      return load();
                    })
                    .catch((err) =>
                      pushToast({ title: "Upload failed", description: errorMessage(err), tone: "error" }),
                    );
                }}
              />
            </label>
          </>
        ) : null}
      </div>

      {loading ? (
        <div className="surface-panel p-6">
          <Spinner label="Loading CMS media…" />
        </div>
      ) : view === "list" ? (
        <DataTable
          columns={listCols}
          rows={rows}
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
          emptyTitle="No CMS media assets"
        />
      ) : (
        <>
          {rows.length === 0 ? (
            <p className="surface-panel p-6 text-center text-sm text-muted">No CMS media found.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {rows.map((m) => (
                <article key={m.id} className="surface-panel overflow-hidden">
                  {m.url ? (
                    <img
                      src={m.url}
                      alt={m.alt_text ?? m.filename}
                      loading="lazy"
                      className="aspect-video w-full cursor-pointer object-cover"
                      onClick={() => openInspector(m)}
                    />
                  ) : (
                    <div className="flex aspect-video items-center justify-center bg-[var(--color-surface-low)] text-xs">
                      {m.filename}
                    </div>
                  )}
                  <div className="space-y-2 p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{m.filename}</span>
                      {(m.usages_count ?? 0) > 0 ? (
                        <Badge tone="success">{m.usages_count} used</Badge>
                      ) : (
                        <Badge tone="neutral">Unused</Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        variant="secondary"
                        className="flex-1 !px-2 !py-1 text-xs"
                        onClick={() => openInspector(m)}
                      >
                        Inspect
                      </Button>
                      <Button
                        variant="ghost"
                        className="!px-2 !py-1 text-xs"
                        onClick={() => copyUrl(m.url)}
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
        title={inspecting ? inspecting.filename : "CMS Asset"}
      >
        {inspecting ? (
          <div className="space-y-4 text-sm">
            {inspecting.url ? (
              <img
                src={inspecting.url}
                alt={inspecting.alt_text ?? inspecting.filename}
                className="max-h-64 w-full rounded-[var(--radius-md)] bg-[var(--color-surface-low)] object-contain"
              />
            ) : null}
            <dl className="grid grid-cols-2 gap-2 rounded-[var(--radius-md)] bg-[var(--color-surface-low)] p-3 text-xs">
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
                <dt className="text-muted">Tracked usages</dt>
                <dd className="font-medium">{inspecting.usages_count ?? 0}</dd>
              </div>
            </dl>
            <Input
              label="Alt text"
              disabled={!canManage}
              value={editAlt}
              onChange={(e) => setEditAlt(e.target.value)}
            />
            {inspecting.usages?.length ? (
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3 text-xs">
                <p className="mb-1 font-semibold">Content references</p>
                <ul className="space-y-1 text-muted">
                  {inspecting.usages.map((u) => (
                    <li key={u.id}>
                      {u.usable_type} #{u.usable_id} {u.field_key ? `(${u.field_key})` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {canManage ? (
                <Button
                  onClick={() => {
                    const id = inspecting.id;
                    void updateCmsMedia(id, { alt_text: editAlt })
                      .then((res) => {
                        setInspecting(res.data);
                        pushToast({ title: "Alt text saved", tone: "success" });
                        return load();
                      })
                      .catch((err) =>
                        pushToast({ title: "Save failed", description: errorMessage(err), tone: "error" }),
                      );
                  }}
                >
                  Save metadata
                </Button>
              ) : null}
              <Button variant="secondary" onClick={() => copyUrl(inspecting.url)}>
                Copy URL
              </Button>
              {canManage ? (
                <Button variant="danger" onClick={() => setDeleting(inspecting)}>
                  Delete
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={deleting != null}
        title="Delete CMS asset?"
        message={
          (deleting?.usages_count ?? 0) > 0
            ? `This asset has ${deleting?.usages_count} tracked reference(s). Published pages or articles will block deletion.`
            : `Delete "${deleting?.filename}" permanently?`
        }
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          const id = deleting.id;
          setDeleting(null);
          setInspecting(null);
          void deleteCmsMedia(id)
            .then(() => {
              pushToast({ title: "Asset deleted", tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Delete blocked", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
