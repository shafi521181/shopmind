import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Drawer } from "@/components/ui/Drawer";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import {
  ArticleForm,
  type ArticleFormPayload,
} from "@/features/cms/components/ArticleForm";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import {
  approveArticle,
  createArticle,
  listArticles,
  publishArticle,
  submitArticle,
  updateArticle,
  type CmsArticle,
} from "@/services/cms";

export function ArticlesPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canPublish = hasPermission("cms.publish");
  const canManage = hasPermission("cms.manage");
  const [rows, setRows] = useState<CmsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selected, setSelected] = useState<CmsArticle | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<"submit" | "approve" | "publish" | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await listArticles();
      setRows(unwrapList<CmsArticle>(res.data));
    } catch (err) {
      pushToast({ title: "Articles load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openCreate() {
    setSelected(null);
    setDrawerOpen(true);
  }

  function openEdit(article: CmsArticle) {
    setSelected(article);
    setDrawerOpen(true);
  }

  async function handleSubmit(payload: ArticleFormPayload) {
    setBusy(true);
    try {
      if (selected) {
        const res = await updateArticle(selected.id, payload);
        setSelected(res.data);
        pushToast({ title: "Article saved", tone: "success" });
      } else {
        const res = await createArticle(payload);
        setSelected(res.data);
        pushToast({ title: "Article draft created", tone: "success" });
      }
      await load();
    } catch (err) {
      pushToast({
        title: selected ? "Save failed" : "Create failed",
        description: errorMessage(err),
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<CmsArticle>[] = [
    {
      id: "title",
      header: "Article",
      sortable: true,
      filterable: true,
      sortValue: (r) => r.title,
      filterValue: (r) => r.title,
      cell: (r) => (
        <button
          type="button"
          className="font-medium text-[var(--color-ai-violet)] hover:underline"
          onClick={() => openEdit(r)}
        >
          {r.title}
        </button>
      ),
    },
    { id: "slug", header: "Slug", cell: (r) => r.slug },
    { id: "type", header: "Type", cell: (r) => r.type ?? "—" },
    { id: "locale", header: "Locale", cell: (r) => r.locale ?? "en" },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    {
      id: "actions",
      header: "Actions",
      cell: (r) => (
        <Button variant="secondary" className="!px-2 !py-1 text-xs" onClick={() => openEdit(r)}>
          View / Edit
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "CMS", to: "/content/cms" }, { label: "Editorial" }]}
        title="Editorial & blog management"
        description="Blog, buying guides, and editorial content with full Create/Edit parity + publish workflow."
        actions={
          canManage ? <Button onClick={openCreate}>+ New article</Button> : undefined
        }
      />

      <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} loading={loading} />

      <Drawer
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setSelected(null);
        }}
        title={selected ? `Edit: ${selected.title}` : "Create article"}
      >
        <div className="space-y-4 p-4">
          {selected ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
              <StatusBadge status={selected.workflow_status ?? selected.status} />
              <div className="flex flex-wrap gap-2">
                {canManage ? (
                  <Button variant="secondary" className="text-xs" onClick={() => setPending("submit")}>
                    Submit review
                  </Button>
                ) : null}
                {canPublish ? (
                  <>
                    <Button variant="secondary" className="text-xs" onClick={() => setPending("approve")}>
                      Approve
                    </Button>
                    <Button className="text-xs" onClick={() => setPending("publish")}>
                      Publish
                    </Button>
                  </>
                ) : null}
              </div>
            </div>
          ) : null}
          <ArticleForm
            key={selected ? `edit-${selected.id}` : "create"}
            mode={selected ? "edit" : "create"}
            initial={selected}
            busy={busy}
            onSubmit={handleSubmit}
            onCancel={() => {
              setDrawerOpen(false);
              setSelected(null);
            }}
          />
        </div>
      </Drawer>

      <ConfirmDialog
        open={pending != null}
        title={`Confirm ${pending}?`}
        message="Editorial workflow uses draft / review / published statuses."
        confirmLabel="Confirm"
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (!selected || !pending) return;
          const action = pending;
          setPending(null);
          const run =
            action === "submit"
              ? submitArticle(selected.id)
              : action === "approve"
                ? approveArticle(selected.id)
                : publishArticle(selected.id);
          void run
            .then((res) => {
              setSelected(res.data);
              pushToast({ title: `Article ${action}`, tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: `${action} failed`, description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
