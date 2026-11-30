import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Drawer } from "@/components/ui/Drawer";
import { Input } from "@/components/ui/Input";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import {
  CategoryForm,
  type CategoryFormPayload,
} from "@/features/catalog/components/CategoryForm";
import { buildListQuery, useServerTable } from "@/hooks/useServerTable";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator } from "@/lib/paginator";
import {
  bulkCategoryVisibility,
  createCategory,
  deleteCategory,
  listAttributes,
  listCategories,
  syncCategoryAttributes,
  syncCategoryTemplates,
  updateCategory,
  type CatalogAttribute,
  type CatalogCategory,
} from "@/services/catalog";

export function CategoriesPage() {
  const { pushToast } = useUi();
  const [allCategories, setAllCategories] = useState<CatalogCategory[]>([]);
  const [attributes, setAttributes] = useState<CatalogAttribute[]>([]);
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);
  const [pendingDelete, setPendingDelete] = useState<CatalogCategory | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<CatalogCategory | null>(null);
  const [busy, setBusy] = useState(false);
  const [templateCategoryId, setTemplateCategoryId] = useState("");
  const [templateLabel, setTemplateLabel] = useState("");
  const [templateGroup, setTemplateGroup] = useState("General");

  const table = useServerTable<CatalogCategory>({
    urlKey: "categories",
    defaultSort: "sort_order",
    defaultDirection: "asc",
    defaultFilters: { is_active: "" },
    fetchPage: async (query, signal) => {
      const qs = buildListQuery(query, { paginated: "1" });
      const res = await listCategories(Object.fromEntries(new URLSearchParams(qs).entries()), {
        signal,
      });
      return unwrapPaginator<CatalogCategory>(res);
    },
  });

  async function loadOptions() {
    try {
      const [c, a] = await Promise.all([
        listCategories({ light: "1", per_page: "100" }),
        listAttributes({ per_page: "100" }),
      ]);
      setAllCategories(unwrapList<CatalogCategory>(c.data));
      setAttributes(unwrapList<CatalogAttribute>(a.data));
    } catch {
      /* non-blocking */
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadOptions());
  }, []);

  function openCreate() {
    setEditing(null);
    setDrawerOpen(true);
  }

  function openEdit(category: CatalogCategory) {
    setEditing(category);
    setDrawerOpen(true);
  }

  async function handleSubmit(payload: CategoryFormPayload) {
    setBusy(true);
    try {
      const { attribute_ids, ...fields } = payload;
      if (editing) {
        await updateCategory(editing.id, fields);
        await syncCategoryAttributes(
          editing.id,
          attribute_ids.map((attribute_id, sort_order) => ({ attribute_id, sort_order })),
        );
        pushToast({ title: "Category saved", tone: "success" });
      } else {
        const res = await createCategory(fields);
        if (attribute_ids.length > 0) {
          await syncCategoryAttributes(
            res.data.id,
            attribute_ids.map((attribute_id, sort_order) => ({ attribute_id, sort_order })),
          );
        }
        pushToast({ title: "Category created", tone: "success" });
      }
      setDrawerOpen(false);
      setEditing(null);
      table.reload();
      await loadOptions();
    } catch (err) {
      pushToast({
        title: editing ? "Save failed" : "Create failed",
        description: errorMessage(err),
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<CatalogCategory>[] = [
    {
      id: "name",
      header: "Category",
      sortable: true,
      cell: (r) => (
        <div>
          <button
            type="button"
            className="font-semibold text-[var(--color-primary)] hover:underline"
            onClick={() => openEdit(r)}
          >
            {r.name}
          </button>
          <p className="text-xs text-muted">/{r.slug}</p>
        </div>
      ),
    },
    {
      id: "parent",
      header: "Parent",
      cell: (r) => r.parent?.name ?? allCategories.find((x) => x.id === r.parent_id)?.name ?? "Root",
    },
    {
      id: "products",
      header: "Products",
      cell: (r) => <span className="tabular-nums text-xs">{r.products_count ?? 0}</span>,
    },
    {
      id: "sort_order",
      header: "Order",
      sortable: true,
      cell: (r) => <span className="tabular-nums text-xs">{r.sort_order ?? 0}</span>,
    },
    {
      id: "status",
      header: "Status",
      sortable: true,
      cell: (r) => <StatusBadge status={r.is_active === false ? "inactive" : "active"} />,
    },
    {
      id: "homepage",
      header: "Homepage",
      cell: (r) => (
        <Button
          variant="ghost"
          className="!px-2 !py-1 text-xs"
          onClick={() =>
            void updateCategory(r.id, { show_on_homepage: !r.show_on_homepage })
              .then(() => {
                table.reload();
                return loadOptions();
              })
              .catch((err) =>
                pushToast({
                  title: "Homepage update failed",
                  description: errorMessage(err),
                  tone: "error",
                }),
              )
          }
        >
          {r.show_on_homepage ? "On home" : "Off home"}
        </Button>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: (r) => (
        <div className="flex gap-1">
          <Button variant="secondary" className="!px-2 !py-1 text-xs" onClick={() => openEdit(r)}>
            Edit
          </Button>
          <Button variant="danger" className="!px-2 !py-1 text-xs" onClick={() => setPendingDelete(r)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  async function saveTemplate() {
    if (!templateCategoryId || !templateLabel) return;
    try {
      await syncCategoryTemplates(templateCategoryId, [
        { label: templateLabel, group_name: templateGroup || "General", sort_order: 0 },
      ]);
      pushToast({ title: "Specification template saved", tone: "success" });
      setTemplateLabel("");
      table.reload();
    } catch (err) {
      pushToast({ title: "Template sync failed", description: errorMessage(err), tone: "error" });
    }
  }

  async function bulkToggle(active: boolean) {
    if (!selectedIds.length) return;
    try {
      await bulkCategoryVisibility(selectedIds.map(Number), active);
      pushToast({ title: active ? "Categories activated" : "Categories deactivated", tone: "success" });
      setSelectedIds([]);
      table.reload();
    } catch (err) {
      pushToast({ title: "Bulk update failed", description: errorMessage(err), tone: "error" });
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Catalog", to: "/commerce/catalog/products" }, { label: "Categories" }]}
        title="Category management"
        description="Hierarchy, SEO metadata, visibility, attribute mapping, and homepage slots (max 5)."
        actions={
          <>
            <Button variant="secondary" onClick={() => table.reload()}>
              Refresh
            </Button>
            <Button onClick={openCreate}>+ Add category</Button>
          </>
        }
      />

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-2">
        <SearchInput
          label="Search categories"
          value={table.search}
          onChange={(e) => table.setSearch(e.target.value)}
          placeholder="Name or slug"
        />
        <Select
          label="Status"
          value={table.filters.is_active}
          onChange={(e) => table.setFilter("is_active", e.target.value)}
        >
          <option value="">All</option>
          <option value="1">Active</option>
          <option value="0">Inactive</option>
        </Select>
      </div>

      <DataTable
        columns={columns}
        rows={table.rows}
        rowKey={(r) => r.id}
        loading={table.loading}
        error={table.error}
        onRetry={table.reload}
        selectable
        onSelectionChange={setSelectedIds}
        bulkActions={[
          {
            id: "activate",
            label: "Enable",
            variant: "secondary",
            disabled: !selectedIds.length,
            onClick: () => void bulkToggle(true),
          },
          {
            id: "deactivate",
            label: "Disable",
            variant: "secondary",
            disabled: !selectedIds.length,
            onClick: () => void bulkToggle(false),
          },
        ]}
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

      <section className="surface-panel space-y-3 p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Specification templates</h2>
        <div className="grid gap-3 md:grid-cols-4">
          <Select label="Category" value={templateCategoryId} onChange={(e) => setTemplateCategoryId(e.target.value)}>
            <option value="">Select</option>
            {allCategories.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>
          <Input label="Spec label" value={templateLabel} onChange={(e) => setTemplateLabel(e.target.value)} />
          <Input label="Group" value={templateGroup} onChange={(e) => setTemplateGroup(e.target.value)} />
          <div className="flex items-end">
            <Button className="w-full" onClick={() => void saveTemplate()}>
              Sync template
            </Button>
          </div>
        </div>
      </section>

      <Drawer
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
        title={editing ? `Edit ${editing.name}` : "Create category"}
      >
        <div className="p-4">
          <CategoryForm
            key={editing ? `edit-${editing.id}` : "create"}
            mode={editing ? "edit" : "create"}
            initial={editing}
            allCategories={allCategories}
            attributes={attributes}
            busy={busy}
            onSubmit={handleSubmit}
            onCancel={() => {
              setDrawerOpen(false);
              setEditing(null);
            }}
          />
        </div>
      </Drawer>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete category?"
        message={`Delete “${pendingDelete?.name ?? ""}”? Categories with products or child categories cannot be deleted.`}
        danger
        confirmLabel="Delete"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) return;
          void deleteCategory(pendingDelete.id)
            .then(() => {
              setPendingDelete(null);
              pushToast({ title: "Category deleted", tone: "success" });
              table.reload();
              return loadOptions();
            })
            .catch((err) =>
              pushToast({ title: "Delete failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
