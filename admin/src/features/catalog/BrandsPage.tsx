import { useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Drawer } from "@/components/ui/Drawer";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { BrandForm, type BrandFormPayload } from "@/features/catalog/components/BrandForm";
import { buildListQuery, useServerTable } from "@/hooks/useServerTable";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator } from "@/lib/paginator";
import {
  bulkBrandVisibility,
  createBrand,
  deleteBrand,
  getBrand,
  listBrands,
  updateBrand,
  type CatalogBrand,
} from "@/services/catalog";

export function BrandsPage() {
  const { pushToast } = useUi();
  const [pendingDelete, setPendingDelete] = useState<CatalogBrand | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<CatalogBrand | null>(null);
  const [busy, setBusy] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);

  const table = useServerTable<CatalogBrand>({
    urlKey: "brands",
    defaultSort: "name",
    defaultDirection: "asc",
    defaultFilters: { is_active: "" },
    fetchPage: async (query, signal) => {
      const qs = buildListQuery(query);
      const res = await listBrands(Object.fromEntries(new URLSearchParams(qs).entries()), {
        signal,
      });
      return unwrapPaginator<CatalogBrand>(res);
    },
  });

  function openCreate() {
    setEditing(null);
    setDrawerOpen(true);
  }

  async function openDrawer(brand: CatalogBrand) {
    setEditing(brand);
    setDrawerOpen(true);
    try {
      const res = await getBrand(brand.id);
      setEditing(res.data);
    } catch {
      /* fallback to row */
    }
  }

  async function handleSubmit(payload: BrandFormPayload) {
    setBusy(true);
    try {
      if (editing) {
        await updateBrand(editing.id, payload);
        pushToast({ title: "Brand updated", tone: "success" });
      } else {
        await createBrand(payload);
        pushToast({ title: "Brand created", tone: "success" });
      }
      setDrawerOpen(false);
      setEditing(null);
      table.reload();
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

  const columns: Column<CatalogBrand>[] = [
    {
      id: "name",
      header: "Brand",
      sortable: true,
      cell: (r) => (
        <button
          type="button"
          className="font-semibold text-[var(--color-primary)] hover:underline"
          onClick={() => void openDrawer(r)}
        >
          {r.name}
        </button>
      ),
    },
    { id: "slug", header: "Slug", cell: (r) => r.slug },
    {
      id: "products",
      header: "Products",
      cell: (r) => <span className="tabular-nums text-xs">{r.products_count ?? 0}</span>,
    },
    {
      id: "is_active",
      header: "Status",
      sortable: true,
      cell: (r) => <StatusBadge status={r.is_active === false ? "inactive" : "active"} />,
    },
    {
      id: "actions",
      header: "Actions",
      cell: (r) => (
        <div className="flex gap-1">
          <Button variant="secondary" className="!px-2 !py-1 text-xs" onClick={() => void openDrawer(r)}>
            View / Edit
          </Button>
          <Button variant="danger" className="!px-2 !py-1 text-xs" onClick={() => setPendingDelete(r)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  async function bulkToggle(active: boolean) {
    if (!selectedIds.length) return;
    try {
      await bulkBrandVisibility(selectedIds.map(Number), active);
      pushToast({ title: active ? "Brands enabled" : "Brands disabled", tone: "success" });
      setSelectedIds([]);
      table.reload();
    } catch (err) {
      pushToast({ title: "Bulk update failed", description: errorMessage(err), tone: "error" });
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Catalog", to: "/commerce/catalog/products" }, { label: "Brands" }]}
        title="Brand management"
        description="Server-paginated brand directory with SEO, logo, website, and product links."
        actions={
          <>
            <Button variant="secondary" onClick={() => table.reload()}>
              Refresh
            </Button>
            <Button onClick={openCreate}>+ Add brand</Button>
          </>
        }
      />

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-2">
        <SearchInput
          label="Search brands"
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
        emptyTitle="No brands"
        emptyDescription="Create a brand or clear search."
        selectable
        onSelectionChange={setSelectedIds}
        bulkActions={[
          {
            id: "enable",
            label: "Enable",
            variant: "secondary",
            disabled: !selectedIds.length,
            onClick: () => void bulkToggle(true),
          },
          {
            id: "disable",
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

      <Drawer
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
        title={editing ? `Brand · ${editing.name}` : "Create brand"}
      >
        <div className="space-y-4 p-4">
          <BrandForm
            key={editing ? `edit-${editing.id}-${editing.updated_at ?? ""}` : "create"}
            mode={editing ? "edit" : "create"}
            initial={editing}
            busy={busy}
            onSubmit={handleSubmit}
            onCancel={() => {
              setDrawerOpen(false);
              setEditing(null);
            }}
          />
          {editing && (editing.products ?? []).length > 0 ? (
            <div className="border-t border-[var(--color-border)] pt-3">
              <p className="mb-1 text-xs font-semibold uppercase text-muted">
                Associated products ({editing.products_count ?? editing.products?.length})
              </p>
              <ul className="space-y-1 text-xs">
                {editing.products?.map((p) => (
                  <li key={p.id}>
                    <Link className="text-[var(--color-primary)] hover:underline" to={`/commerce/catalog/products/${p.id}`}>
                      {p.name}
                    </Link>{" "}
                    ({p.status})
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Drawer>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete brand?"
        message={`Delete “${pendingDelete?.name ?? ""}”? Brands assigned to products cannot be deleted.`}
        confirmLabel="Delete"
        danger
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) return;
          void deleteBrand(pendingDelete.id)
            .then(() => {
              pushToast({ title: "Brand deleted", tone: "success" });
              setPendingDelete(null);
              table.reload();
            })
            .catch((err) =>
              pushToast({ title: "Delete failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
