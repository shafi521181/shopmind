import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { KpiCard } from "@/components/ui/KpiCard";
import { Modal } from "@/components/ui/Modal";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { useHashScroll } from "@/hooks/useHashScroll";
import { errorMessage } from "@/lib/errors";
import { formatCount } from "@/lib/money";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  createRedirect,
  deleteRedirect,
  fetchSeoAudit,
  listRedirects,
  updateRedirect,
  type SeoAuditItem,
  type SeoRedirectRow,
} from "@/services/cms";

export function SeoPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("cms.manage");

  const [rows, setRows] = useState<SeoRedirectRow[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  useHashScroll(!loading);

  const [auditSummary, setAuditSummary] = useState<{
    total_audited: number;
    with_warnings: number;
    active_redirects: number;
  } | null>(null);
  const [auditItems, setAuditItems] = useState<SeoAuditItem[]>([]);
  const [onlyWarnings, setOnlyWarnings] = useState(true);

  const [form, setForm] = useState({
    from_path: "",
    to_path: "",
    status_code: "301",
    note: "",
  });
  const [editing, setEditing] = useState<SeoRedirectRow | null>(null);
  const [deleting, setDeleting] = useState<SeoRedirectRow | null>(null);

  const [previewTitle, setPreviewTitle] = useState("ShopMind AI — Flagship Storefront");
  const [previewPath, setPreviewPath] = useState("/products/wireless-anc-headphones");
  const [previewDesc, setPreviewDesc] = useState(
    "Curated products with verified inventory, BDT pricing, and AI shopping intelligence.",
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page) };
      if (q) params.q = q;
      const [redRes, audRes] = await Promise.all([listRedirects(params), fetchSeoAudit()]);
      const p = unwrapPaginator<SeoRedirectRow>(redRes);
      setRows(p.rows);
      setMeta(p.meta);
      setAuditSummary(audRes.data.summary);
      setAuditItems(audRes.data.items);
    } catch (err) {
      pushToast({ title: "SEO data failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast, q]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const filteredAudit = useMemo(
    () => (onlyWarnings ? auditItems.filter((i) => i.warnings.length > 0) : auditItems),
    [auditItems, onlyWarnings],
  );

  const auditCols: Column<SeoAuditItem>[] = [
    { id: "entity", header: "Type", cell: (r) => <Badge tone="neutral">{r.entity}</Badge> },
    {
      id: "name",
      header: "Resource",
      cell: (r) =>
        r.entity === "cms_page" ? (
          <Link className="font-medium text-[var(--color-ai-violet)] hover:underline" to={`/content/cms/visual/${r.id}`}>
            {r.name}
          </Link>
        ) : r.entity === "product" ? (
          <Link className="font-medium text-[var(--color-ai-violet)] hover:underline" to={`/commerce/catalog/products/${r.id}`}>
            {r.name}
          </Link>
        ) : (
          <span className="font-medium">{r.name}</span>
        ),
    },
    { id: "slug", header: "Path", cell: (r) => <span className="font-mono text-xs">{r.slug}</span> },
    {
      id: "title",
      header: "SEO title",
      cell: (r) => r.seo_title ?? <span className="text-xs text-muted">Missing</span>,
    },
    {
      id: "warnings",
      header: "Audit warnings",
      cell: (r) =>
        r.warnings.length === 0 ? (
          <Badge tone="success">Clean</Badge>
        ) : (
          <div className="flex flex-wrap gap-1">
            {r.warnings.map((w) => (
              <Badge key={w} tone="warn">
                {w.replace(/_/g, " ")}
              </Badge>
            ))}
          </div>
        ),
    },
  ];

  const redirectCols: Column<SeoRedirectRow>[] = [
    {
      id: "paths",
      header: "Redirect rule",
      cell: (r) => (
        <span className="font-mono text-xs">
          {r.from_path} → {r.to_path}
        </span>
      ),
    },
    { id: "code", header: "HTTP", cell: (r) => String(r.status_code) },
    { id: "status", header: "State", cell: (r) => <StatusBadge status={r.is_active ? "active" : "inactive"} /> },
    { id: "note", header: "Note", cell: (r) => r.note ?? "—" },
    {
      id: "actions",
      header: "Actions",
      cell: (r) =>
        canManage ? (
          <div className="flex flex-wrap gap-1.5">
            <Button variant="secondary" className="!px-2 !py-1 text-xs" onClick={() => setEditing(r)}>
              Edit
            </Button>
            <Button
              variant="ghost"
              className="!px-2 !py-1 text-xs"
              onClick={() =>
                void updateRedirect(r.id, { is_active: !r.is_active }).then(() => load())
              }
            >
              {r.is_active ? "Disable" : "Enable"}
            </Button>
            <Button variant="danger" className="!px-2 !py-1 text-xs" onClick={() => setDeleting(r)}>
              Delete
            </Button>
          </div>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "CMS", to: "/content/cms" }, { label: "SEO & Redirects" }]}
        title="SEO operations & redirect manager"
        description="Metadata coverage audit, safe internal-path redirects with loop blocking, Open Graph preview, and sitemap/indexing alignment."
        actions={
          <Link to="/admin/settings">
            <Button variant="secondary">Indexing & sitemap defaults →</Button>
          </Link>
        }
      />

      {auditSummary ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <KpiCard label="Entities audited" value={formatCount(auditSummary.total_audited)} />
          <KpiCard label="Items with SEO warnings" value={formatCount(auditSummary.with_warnings)} />
          <KpiCard label="Active redirects" value={formatCount(auditSummary.active_redirects)} />
        </div>
      ) : null}

      <section className="surface-panel grid gap-4 p-4 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-sm font-semibold">SERP & Open Graph snippet preview</h2>
          <Input label="Meta title" value={previewTitle} onChange={(e) => setPreviewTitle(e.target.value)} />
          <Input label="Canonical path" value={previewPath} onChange={(e) => setPreviewPath(e.target.value)} />
          <Input
            label="Meta description"
            value={previewDesc}
            onChange={(e) => setPreviewDesc(e.target.value)}
          />
          <p className="text-xs text-muted">
            Title length: {previewTitle.length}/60 · Description length: {previewDesc.length}/160
          </p>
        </div>
        <div className="flex flex-col justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white p-4">
          <p className="text-xs text-emerald-700">shopmind.local{previewPath}</p>
          <p className="mt-1 text-base font-semibold text-blue-700">
            {previewTitle || "Untitled Page · ShopMind AI"}
          </p>
          <p className="mt-1 text-xs text-muted">
            {previewDesc || "No meta description set."}
          </p>
        </div>
      </section>

      <div id="redirects" className="scroll-mt-24 space-y-4">
      {canManage ? (
        <form
          className="surface-panel grid gap-3 p-4 md:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault();
            void createRedirect({
              from_path: form.from_path,
              to_path: form.to_path,
              status_code: Number(form.status_code),
              note: form.note || undefined,
            })
              .then(() => {
                pushToast({ title: "Redirect created", tone: "success" });
                setForm({ from_path: "", to_path: "", status_code: "301", note: "" });
                return load();
              })
              .catch((err) =>
                pushToast({ title: "Redirect blocked", description: errorMessage(err), tone: "error" }),
              );
          }}
        >
          <Input
            label="From internal path"
            value={form.from_path}
            onChange={(e) => setForm({ ...form, from_path: e.target.value })}
            placeholder="/old-path"
            required
          />
          <Input
            label="To internal path"
            value={form.to_path}
            onChange={(e) => setForm({ ...form, to_path: e.target.value })}
            placeholder="/new-path"
            required
          />
          <Select
            label="Status code"
            value={form.status_code}
            onChange={(e) => setForm({ ...form, status_code: e.target.value })}
          >
            <option value="301">301 (Permanent)</option>
            <option value="302">302 (Temporary)</option>
          </Select>
          <Input
            label="Note"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />
          <div className="md:col-span-4">
            <Button type="submit" disabled={!form.from_path || !form.to_path}>
              Create redirect (loop & scheme validated)
            </Button>
          </div>
        </form>
      ) : null}

      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Configured redirects</h3>
          <SearchInput
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Filter redirects…"
          />
        </div>
        <DataTable
          columns={redirectCols}
          rows={rows}
          rowKey={(r) => r.id}
          loading={loading}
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
          emptyTitle="No redirects configured"
        />
      </section>
      </div>

      <section id="metadata" className="scroll-mt-24 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Metadata coverage audit</h3>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={onlyWarnings}
              onChange={(e) => setOnlyWarnings(e.target.checked)}
            />
            Show items with warnings only
          </label>
        </div>
        <DataTable
          columns={auditCols}
          rows={filteredAudit}
          rowKey={(r) => `${r.entity}-${r.id}`}
          loading={loading}
          emptyTitle="Zero SEO warnings"
          emptyDescription="All audited CMS pages, articles, products, categories, and brands have complete SEO metadata."
        />
      </section>

      <Modal
        open={editing != null}
        onClose={() => setEditing(null)}
        title={editing ? `Edit Redirect #${editing.id}` : "Edit Redirect"}
      >
        {editing ? (
          <div className="space-y-3">
            <Input
              label="From path"
              value={editing.from_path}
              onChange={(e) => setEditing({ ...editing, from_path: e.target.value })}
            />
            <Input
              label="To path"
              value={editing.to_path}
              onChange={(e) => setEditing({ ...editing, to_path: e.target.value })}
            />
            <Select
              label="HTTP Status"
              value={String(editing.status_code)}
              onChange={(e) => setEditing({ ...editing, status_code: Number(e.target.value) })}
            >
              <option value="301">301</option>
              <option value="302">302</option>
            </Select>
            <Input
              label="Note"
              value={editing.note ?? ""}
              onChange={(e) => setEditing({ ...editing, note: e.target.value })}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editing.is_active}
                onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
              />
              Active
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  const target = editing;
                  setEditing(null);
                  void updateRedirect(target.id, {
                    from_path: target.from_path,
                    to_path: target.to_path,
                    status_code: target.status_code,
                    note: target.note,
                    is_active: target.is_active,
                  })
                    .then(() => {
                      pushToast({ title: "Redirect updated", tone: "success" });
                      return load();
                    })
                    .catch((err) =>
                      pushToast({ title: "Update blocked", description: errorMessage(err), tone: "error" }),
                    );
                }}
              >
                Save redirect
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={deleting != null}
        title="Delete redirect?"
        message={deleting ? `Remove redirect ${deleting.from_path} → ${deleting.to_path}?` : ""}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          const id = deleting.id;
          setDeleting(null);
          void deleteRedirect(id)
            .then(() => {
              pushToast({ title: "Redirect deleted", tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Delete failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
