import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { buildListQuery, useServerTable } from "@/hooks/useServerTable";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator } from "@/lib/paginator";
import {
  approvePage,
  archivePage,
  createPage,
  duplicatePage,
  issuePreviewToken,
  listPages,
  publishPage,
  restorePage,
  submitPage,
  type CmsPage,
} from "@/services/cms";

const STOREFRONT_URL = import.meta.env.VITE_STOREFRONT_URL ?? "http://127.0.0.1:3000";

export function PageDirectoryPage() {
  const { pushToast } = useUi();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const canPublish = hasPermission("cms.publish");
  const canManage = hasPermission("cms.manage");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [template, setTemplate] = useState("default");
  const [locale, setLocale] = useState("en");
  const [showArchived, setShowArchived] = useState(false);
  const [pending, setPending] = useState<{ id: number; action: "submit" | "approve" | "publish" } | null>(
    null,
  );

  const table = useServerTable<CmsPage>({
    urlKey: "cms_pages",
    defaultSort: "updated_at",
    defaultDirection: "desc",
    defaultFilters: { status: "", workflow_status: "", template: "", locale: "" },
    fetchPage: async (query, signal) => {
      const qs = buildListQuery(query, showArchived ? { include_archived: "1" } : {});
      const res = await listPages(
        Object.fromEntries(new URLSearchParams(qs).entries()),
        { signal },
      );
      return unwrapPaginator<CmsPage>(res);
    },
  });

  const columns = useMemo<Column<CmsPage>[]>(
    () => [
      {
        id: "title",
        header: "Page",
        sortable: true,
        cell: (r) => (
          <div>
            <Link
              className="font-semibold text-[var(--color-primary)] hover:underline"
              to={`/content/cms/visual/${r.id}`}
            >
              {r.title}
            </Link>
            <p className="text-xs text-muted">
              /{r.slug} · {r.template ?? "default"}
            </p>
          </div>
        ),
      },
      { id: "locale", header: "Locale", cell: (r) => r.locale ?? "en" },
      {
        id: "status",
        header: "Status",
        sortable: true,
        cell: (r) => <StatusBadge status={r.workflow_status ?? r.status} />,
      },
      {
        id: "sections",
        header: "Sections",
        cell: (r) => (
          <span className="text-xs tabular-nums text-muted">{r.sections_count ?? r.sections?.length ?? 0}</span>
        ),
        className: "hidden md:table-cell",
      },
      {
        id: "updated_at",
        header: "Updated",
        sortable: true,
        cell: (r) => (
          <span className="text-xs text-muted">
            {r.updated_at ? new Date(r.updated_at).toLocaleDateString() : "—"}
          </span>
        ),
        className: "hidden lg:table-cell",
      },
      {
        id: "actions",
        header: "Actions",
        cell: (r) => (
          <div className="flex items-center gap-1.5">
            <Link to={`/content/cms/visual/${r.id}`}>
              <Button variant="secondary" className="!px-2.5 !py-1 text-xs">
                Visual edit
              </Button>
            </Link>
            <ActionMenu
              label={`Actions for ${r.title}`}
              items={[
                {
                  id: "preview",
                  label: "Preview draft",
                  onSelect: () => {
                    void issuePreviewToken(r.id)
                      .then((res) => {
                        window.open(
                          `${STOREFRONT_URL}/preview/cms?token=${encodeURIComponent(res.data.token)}`,
                          "_blank",
                          "noopener,noreferrer",
                        );
                      })
                      .catch((err) =>
                        pushToast({ title: "Preview failed", description: errorMessage(err), tone: "error" }),
                      );
                  },
                },
                ...(canManage
                  ? [
                      {
                        id: "duplicate",
                        label: "Duplicate",
                        onSelect: () =>
                          void duplicatePage(r.id)
                            .then((res) => {
                              pushToast({ title: "Page duplicated", tone: "success" });
                              navigate(`/content/cms/visual/${res.data.id}`);
                            })
                            .catch((err) =>
                              pushToast({
                                title: "Duplicate failed",
                                description: errorMessage(err),
                                tone: "error",
                              }),
                            ),
                      },
                      r.archived_at
                        ? {
                            id: "restore",
                            label: "Restore from archive",
                            onSelect: () =>
                              void restorePage(r.id)
                                .then(() => {
                                  pushToast({ title: "Page restored", tone: "success" });
                                  table.reload();
                                })
                                .catch((err) =>
                                  pushToast({
                                    title: "Restore failed",
                                    description: errorMessage(err),
                                    tone: "error",
                                  }),
                                ),
                          }
                        : {
                            id: "archive",
                            label: "Archive",
                            onSelect: () =>
                              void archivePage(r.id)
                                .then(() => {
                                  pushToast({ title: "Page archived", tone: "success" });
                                  table.reload();
                                })
                                .catch((err) =>
                                  pushToast({
                                    title: "Archive failed",
                                    description: errorMessage(err),
                                    tone: "error",
                                  }),
                                ),
                          },
                      {
                        id: "submit",
                        label: "Submit review",
                        onSelect: () => setPending({ id: r.id, action: "submit" }),
                      },
                    ]
                  : []),
                ...(canPublish
                  ? [
                      {
                        id: "approve",
                        label: "Approve",
                        onSelect: () => setPending({ id: r.id, action: "approve" }),
                      },
                      {
                        id: "publish",
                        label: "Publish",
                        onSelect: () => setPending({ id: r.id, action: "publish" }),
                      },
                    ]
                  : []),
              ]}
            />
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canManage, canPublish, navigate, pushToast],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Content" }, { label: "CMS" }]}
        title="Page directory"
        description="Visual Page Builder is the primary editor. Draft → Review → Approved → Published."
        actions={
          <Button variant="secondary" onClick={() => table.reload()}>
            Refresh
          </Button>
        }
      />

      {canManage ? (
        <div className="surface-panel grid gap-3 p-4 md:grid-cols-5">
          <Input label="Page title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input
            label="Slug (optional)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="auto from title"
          />
          <Select label="Template" value={template} onChange={(e) => setTemplate(e.target.value)}>
            <option value="default">Default</option>
            <option value="home">Homepage</option>
            <option value="about">About</option>
            <option value="help">Help Center</option>
            <option value="journal">Journal</option>
            <option value="contact">Contact</option>
            <option value="policy">Policy / Returns</option>
            <option value="shop">Shop Editorial</option>
            <option value="category">Category Editorial</option>
            <option value="product">Product Editorial</option>
            <option value="deals">Deals Editorial</option>
            <option value="brand">Brand Editorial</option>
          </Select>
          <Select label="Locale" value={locale} onChange={(e) => setLocale(e.target.value)}>
            <option value="en">English (en)</option>
            <option value="bn">Bangla (bn)</option>
          </Select>
          <div className="flex items-end">
            <Button
              className="w-full"
              disabled={!title.trim()}
              onClick={() =>
                void createPage({
                  title: title.trim(),
                  slug: slug.trim() || undefined,
                  template,
                  locale,
                })
                  .then((res) => {
                    setTitle("");
                    setSlug("");
                    pushToast({ title: "Page draft created", tone: "success" });
                    navigate(`/content/cms/visual/${res.data.id}`);
                  })
                  .catch((err) =>
                    pushToast({ title: "Create failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              + Create & Open Builder
            </Button>
          </div>
        </div>
      ) : null}

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-5">
        <SearchInput
          label="Search"
          value={table.search}
          onChange={(e) => table.setSearch(e.target.value)}
          placeholder="Title, slug, SEO title"
        />
        <Select
          label="Status"
          value={table.filters.status}
          onChange={(e) => table.setFilter("status", e.target.value)}
        >
          <option value="">All</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </Select>
        <Select
          label="Workflow"
          value={table.filters.workflow_status}
          onChange={(e) => table.setFilter("workflow_status", e.target.value)}
        >
          <option value="">All workflow</option>
          <option value="draft">Draft</option>
          <option value="in_review">In review</option>
          <option value="approved">Approved</option>
          <option value="scheduled">Scheduled</option>
          <option value="published">Published</option>
        </Select>
        <Select
          label="Template"
          value={table.filters.template}
          onChange={(e) => table.setFilter("template", e.target.value)}
        >
          <option value="">All templates</option>
          <option value="home">Homepage</option>
          <option value="about">About</option>
          <option value="help">Help</option>
          <option value="journal">Journal</option>
          <option value="contact">Contact</option>
          <option value="shop">Shop</option>
          <option value="default">Default</option>
        </Select>
        <label className="flex items-end gap-2 pb-2 text-sm">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => {
              setShowArchived(e.target.checked);
              table.reload();
            }}
          />
          Show archived
        </label>
      </div>

      <DataTable
        columns={columns}
        rows={table.rows}
        rowKey={(r) => r.id}
        loading={table.loading}
        error={table.error}
        onRetry={table.reload}
        emptyTitle="No pages"
        emptyDescription="Create a page or clear filters."
        server={{
          page: table.meta.current_page,
          pageCount: table.meta.last_page,
          total: table.meta.total,
          pageSize: table.perPage,
          sort: table.sort,
          direction: table.direction,
          onPageChange: table.setPage,
          onPageSizeChange: table.setPerPage,
          onSortChange: table.toggleSort,
          pageSizes: table.pageSizes,
        }}
      />

      <ConfirmDialog
        open={pending != null}
        title={`Confirm ${pending?.action}?`}
        message="Publishing workflow uses explicit statuses only."
        confirmLabel="Confirm"
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (!pending) return;
          const { id, action } = pending;
          setPending(null);
          const run =
            action === "submit"
              ? submitPage(id)
              : action === "approve"
                ? approvePage(id)
                : publishPage(id);
          void run
            .then(() => {
              pushToast({ title: `Page ${action}`, tone: "success" });
              table.reload();
            })
            .catch((err) =>
              pushToast({ title: `${action} failed`, description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
