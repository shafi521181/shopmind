import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { KpiCard } from "@/components/ui/KpiCard";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { TabNavigation } from "@/components/ui/TabNavigation";
import { useUi } from "@/context/UiContext";
import { buildListQuery, useServerTable } from "@/hooks/useServerTable";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { formatMinor } from "@/lib/money";
import { unwrapPaginator } from "@/lib/paginator";
import {
  bulkUpdateProducts,
  deleteProduct,
  listBrands,
  listCategories,
  listProducts,
  productsSummary,
  transitionProduct,
  type CatalogBrand,
  type CatalogCategory,
  type CatalogProduct,
} from "@/services/catalog";

const STATUS_TABS = [
  { id: "all", label: "All", value: "" },
  { id: "published", label: "Published", value: "published" },
  { id: "draft", label: "Drafts", value: "draft" },
  { id: "archived", label: "Archived", value: "archived" },
];

function productThumb(product: CatalogProduct) {
  const media = product.thumbnail ?? product.media?.[0];
  const src = media?.url || media?.path;
  if (src) {
    return (
      <img
        src={src}
        alt=""
        className="h-10 w-10 rounded-[var(--radius-sm)] object-cover bg-[var(--color-surface-low)]"
      />
    );
  }
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary-soft)] text-xs font-bold text-[var(--color-primary)]">
      {product.name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function ProductDirectoryPage() {
  const { pushToast } = useUi();
  const navigate = useNavigate();
  const [pendingDelete, setPendingDelete] = useState<CatalogProduct | null>(null);
  const [busy, setBusy] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [brands, setBrands] = useState<CatalogBrand[]>([]);
  const [summary, setSummary] = useState({ total: 0, published: 0, draft: 0, archived: 0 });

  const table = useServerTable<CatalogProduct>({
    urlKey: "products",
    defaultSort: "updated_at",
    defaultDirection: "desc",
    defaultFilters: {
      status: "",
      category_id: "",
      brand_id: "",
      stock_status: "",
    },
    fetchPage: async (query, signal) => {
      const qs = buildListQuery(query);
      const res = await listProducts(
        Object.fromEntries(new URLSearchParams(qs).entries()),
        { signal },
      );
      return unwrapPaginator<CatalogProduct>(res);
    },
  });

  useEffect(() => {
    void (async () => {
      try {
        const [cats, brandRes] = await Promise.all([
          listCategories({ per_page: "100" }),
          listBrands({ per_page: "100" }),
        ]);
        setCategories(unwrapList<CatalogCategory>(cats.data));
        setBrands(unwrapList<CatalogBrand>(brandRes.data));
      } catch {
        /* non-blocking facet load */
      }
    })();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void productsSummary(
      {
        ...(table.filters.category_id ? { category_id: table.filters.category_id } : {}),
        ...(table.filters.brand_id ? { brand_id: table.filters.brand_id } : {}),
      },
      { signal: controller.signal },
    )
      .then((res) => setSummary(res.data))
      .catch(() => undefined);
    return () => controller.abort();
  }, [table.filters.category_id, table.filters.brand_id]);

  useEffect(() => {
    if (table.error) {
      pushToast({ title: "Catalog load failed", description: table.error, tone: "error" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table.error]);

  async function onPublish(product: CatalogProduct) {
    setBusy(true);
    try {
      await transitionProduct(product.id, "published");
      pushToast({ title: "Published", description: product.name, tone: "success" });
      table.reload();
    } catch (err) {
      pushToast({ title: "Publish failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function onArchive(product: CatalogProduct) {
    setBusy(true);
    try {
      await transitionProduct(product.id, "archived");
      pushToast({ title: "Archived", description: product.name, tone: "success" });
      table.reload();
    } catch (err) {
      pushToast({ title: "Archive failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setBusy(true);
    try {
      await deleteProduct(pendingDelete.id);
      pushToast({ title: "Product deleted", tone: "success" });
      setPendingDelete(null);
      table.reload();
    } catch (err) {
      pushToast({ title: "Delete failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function bulkStatus(status: "published" | "archived") {
    if (selectedIds.length === 0) return;
    setBusy(true);
    try {
      await bulkUpdateProducts({
        idempotency_key: `admin-bulk-${status}-${Date.now()}`,
        updates: selectedIds.map((id) => ({
          id: Number(id),
          fields: { status },
        })),
      });
      pushToast({
        title: `Bulk ${status}`,
        description: `${selectedIds.length} product(s) queued`,
        tone: "success",
      });
      setSelectedIds([]);
      table.reload();
    } catch (err) {
      pushToast({ title: "Bulk update failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  function exportCsv(subset?: CatalogProduct[]) {
    const source = subset ?? table.rows;
    const header = ["id", "name", "sku", "status", "price_minor", "currency", "stock"];
    const lines = [
      header.join(","),
      ...source.map((r) =>
        [
          r.id,
          JSON.stringify(r.name),
          JSON.stringify(r.sku ?? ""),
          r.status,
          r.default_price_amount_minor ?? "",
          r.currency_code ?? "BDT",
          r.stock_available ?? "",
        ].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `shopmind-products-page${table.page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const columns = useMemo<Column<CatalogProduct>[]>(
    () => [
      {
        id: "name",
        header: "Product",
        sortable: true,
        cell: (r) => (
          <div className="flex min-w-[14rem] items-center gap-3">
            {productThumb(r)}
            <div className="min-w-0">
              <Link
                className="block truncate font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)]"
                to={`/commerce/catalog/products/${r.id}`}
              >
                {r.name}
              </Link>
              <p className="truncate text-xs text-muted">
                {r.sku ? `SKU ${r.sku} · ` : ""}
                {r.category?.name ?? "Uncategorized"}
                {r.brand?.name ? ` · ${r.brand.name}` : ""}
              </p>
            </div>
          </div>
        ),
      },
      {
        id: "updated_at",
        header: "Updated",
        sortable: true,
        cell: (r) => (
          <div className="text-xs">
            <p className="font-medium text-[var(--color-text-primary)]">#{r.id}</p>
            <p className="text-muted">
              {r.updated_at ? new Date(r.updated_at).toLocaleDateString() : "—"}
            </p>
          </div>
        ),
      },
      {
        id: "price",
        header: "Price",
        sortable: true,
        cell: (r) => (
          <div className="text-sm">
            <p className="font-semibold tabular-nums">
              {formatMinor(r.default_price_amount_minor, r.currency_code ?? "BDT")}
            </p>
            <p className="text-[11px] text-muted">List price</p>
          </div>
        ),
      },
      {
        id: "stock",
        header: "Stock",
        cell: (r) => (
          <span className="text-sm tabular-nums">
            {typeof r.stock_available === "number" ? r.stock_available : "—"}
          </span>
        ),
        className: "hidden lg:table-cell",
      },
      {
        id: "status",
        header: "Status",
        sortable: true,
        cell: (r) => <StatusBadge status={r.status} />,
      },
      {
        id: "actions",
        header: "Actions",
        cell: (r) => (
          <ActionMenu
            label={`Actions for ${r.name}`}
            items={[
              {
                id: "view",
                label: "View",
                onSelect: () => navigate(`/commerce/catalog/products/${r.id}/view`),
              },
              {
                id: "edit",
                label: "Edit",
                onSelect: () => navigate(`/commerce/catalog/products/${r.id}`),
              },
              r.status !== "published"
                ? {
                    id: "publish",
                    label: "Publish",
                    disabled: busy,
                    onSelect: () => void onPublish(r),
                  }
                : {
                    id: "archive",
                    label: "Archive",
                    disabled: busy,
                    onSelect: () => void onArchive(r),
                  },
              {
                id: "delete",
                label: "Delete",
                tone: "danger",
                onSelect: () => setPendingDelete(r),
              },
            ]}
          />
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [busy, navigate],
  );

  const selectedRows = table.rows.filter((r) => selectedIds.includes(r.id));

  return (
    <div className="space-y-5">
      <PageHeader
        crumbs={[
          { label: "Commerce", to: "/commerce/catalog/products" },
          { label: "Catalog" },
        ]}
        title="Products"
        description="Server-paginated catalog with search, filters, and authorized bulk actions."
        actions={
          <>
            <Button variant="secondary" onClick={() => exportCsv()} disabled={table.rows.length === 0}>
              Export page
            </Button>
            <Button variant="secondary" onClick={() => table.reload()}>
              Refresh
            </Button>
            <Link to="/commerce/catalog/products/new">
              <Button>+ Add product</Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total products"
          value={String(summary.total)}
          hint="Authoritative catalog count"
          period="Live"
          source="products/summary"
        />
        <KpiCard
          label="Published"
          value={String(summary.published)}
          period="Live"
          source="products/summary"
        />
        <KpiCard label="Drafts" value={String(summary.draft)} period="Live" source="products/summary" />
        <KpiCard
          label="Archived"
          value={String(summary.archived)}
          period="Live"
          source="products/summary"
        />
      </div>

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-4">
        <SearchInput
          label="Search"
          value={table.search}
          onChange={(e) => table.setSearch(e.target.value)}
          placeholder="Name, SKU, barcode, category, brand"
        />
        <Select
          label="Category"
          value={table.filters.category_id}
          onChange={(e) => table.setFilter("category_id", e.target.value)}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select
          label="Brand"
          value={table.filters.brand_id}
          onChange={(e) => table.setFilter("brand_id", e.target.value)}
        >
          <option value="">All brands</option>
          {brands.map((b) => (
            <option key={b.id} value={String(b.id)}>
              {b.name}
            </option>
          ))}
        </Select>
        <Select
          label="Stock"
          value={table.filters.stock_status}
          onChange={(e) => table.setFilter("stock_status", e.target.value)}
        >
          <option value="">Any stock</option>
          <option value="in_stock">In stock</option>
          <option value="low_stock">Low stock</option>
          <option value="out_of_stock">Out of stock</option>
        </Select>
      </div>

      <DataTable
        columns={columns}
        rows={table.rows}
        rowKey={(r) => r.id}
        loading={table.loading}
        error={table.error}
        onRetry={table.reload}
        emptyTitle="No products"
        emptyDescription="Create a product or clear filters."
        selectable
        onSelectionChange={setSelectedIds}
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
        bulkActions={[
          {
            id: "export",
            label: "Export",
            variant: "secondary",
            onClick: () => exportCsv(selectedRows),
          },
          {
            id: "publish",
            label: "Publish",
            variant: "secondary",
            disabled: busy || selectedIds.length === 0,
            onClick: () => void bulkStatus("published"),
          },
          {
            id: "archive",
            label: "Archive",
            variant: "secondary",
            disabled: busy || selectedIds.length === 0,
            onClick: () => void bulkStatus("archived"),
          },
          {
            id: "edit",
            label: "Edit info",
            variant: "secondary",
            disabled: selectedIds.length !== 1,
            onClick: () => {
              const id = selectedIds[0];
              if (id != null) navigate(`/commerce/catalog/products/${id}`);
            },
          },
          {
            id: "delete",
            label: "Delete",
            variant: "danger",
            disabled: selectedIds.length !== 1,
            onClick: () => {
              const row = selectedRows[0];
              if (row) setPendingDelete(row);
            },
          },
        ]}
        toolbar={
          <TabNavigation
            tabs={STATUS_TABS}
            value={table.filters.status ?? ""}
            onChange={(v) => table.setFilter("status", v)}
            ariaLabel="Product status"
          />
        }
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete product?"
        message={`Permanently delete “${pendingDelete?.name ?? ""}”? This cannot be undone.`}
        confirmLabel="Delete"
        danger
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
