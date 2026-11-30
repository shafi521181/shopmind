import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Drawer } from "@/components/ui/Drawer";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import {
  SupplierForm,
  type SupplierFormPayload,
} from "@/features/inventory/components/SupplierForm";
import { buildListQuery, useServerTable } from "@/hooks/useServerTable";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator } from "@/lib/paginator";
import {
  createSupplier,
  getSupplier,
  listSuppliers,
  lookupVariants,
  syncSupplierVariants,
  updateSupplier,
  type Supplier,
} from "@/services/inventory";

export function SuppliersPage() {
  const { pushToast } = useUi();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [busy, setBusy] = useState(false);
  const [variantList, setVariantList] = useState<
    Array<{ id: number; sku: string; name: string; product_name?: string | null }>
  >([]);

  const table = useServerTable<Supplier>({
    urlKey: "suppliers",
    defaultSort: "name",
    defaultDirection: "asc",
    defaultFilters: { status: "" },
    fetchPage: async (query, signal) => {
      const qs = buildListQuery(query);
      const res = await listSuppliers(Object.fromEntries(new URLSearchParams(qs).entries()), {
        signal,
      });
      return unwrapPaginator<Supplier>(res);
    },
  });

  useEffect(() => {
    void lookupVariants("")
      .then((res) => setVariantList(unwrapList(res.data)))
      .catch(() => undefined);
  }, []);

  function openCreate() {
    setEditing(null);
    setDrawerOpen(true);
  }

  async function openDetail(row: Supplier) {
    setEditing(row);
    setDrawerOpen(true);
    try {
      const res = await getSupplier(row.id);
      setEditing(res.data);
    } catch {
      /* fallback */
    }
  }

  async function handleSubmit(payload: SupplierFormPayload) {
    setBusy(true);
    try {
      const { variants, ...fields } = payload;
      if (editing) {
        await updateSupplier(editing.id, fields);
        await syncSupplierVariants(editing.id, variants);
        pushToast({ title: "Supplier updated", tone: "success" });
      } else {
        const res = await createSupplier(fields);
        if (variants.length > 0) {
          await syncSupplierVariants(res.data.id, variants);
        }
        pushToast({ title: "Supplier created", tone: "success" });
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

  const columns: Column<Supplier>[] = [
    {
      id: "name",
      header: "Supplier",
      sortable: true,
      cell: (r) => (
        <div>
          <button
            type="button"
            className="font-semibold text-[var(--color-primary)] hover:underline"
            onClick={() => void openDetail(r)}
          >
            {r.name}
          </button>
          <p className="text-xs text-muted">{r.code ?? "—"}</p>
        </div>
      ),
    },
    { id: "contact", header: "Contact", cell: (r) => r.contact_name ?? "—" },
    {
      id: "email",
      header: "Email / Phone",
      cell: (r) => (
        <div className="text-xs">
          <p>{r.email ?? "—"}</p>
          <p className="text-muted">{r.phone ?? ""}</p>
        </div>
      ),
    },
    {
      id: "links",
      header: "SKUs / POs",
      cell: (r) => (
        <span className="text-xs tabular-nums">
          {r.variants_count ?? 0} SKUs · {r.purchase_orders_count ?? 0} POs
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      sortable: true,
      cell: (r) => <StatusBadge status={r.status ?? "active"} />,
    },
    {
      id: "actions",
      header: "Actions",
      cell: (r) => (
        <Button variant="secondary" className="!px-2 !py-1 text-xs" onClick={() => void openDetail(r)}>
          View / Edit
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Inventory", to: "/commerce/inventory" }, { label: "Suppliers" }]}
        title="Supplier management"
        description="Maintain vendor profiles, contact info, notes, and product variant links."
        actions={
          <>
            <Button variant="secondary" onClick={() => table.reload()}>
              Refresh
            </Button>
            <Button onClick={openCreate}>+ Add supplier</Button>
          </>
        }
      />

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-2">
        <SearchInput
          label="Search suppliers"
          value={table.search}
          onChange={(e) => table.setSearch(e.target.value)}
          placeholder="Name, code, contact, email"
        />
        <Select
          label="Status"
          value={table.filters.status}
          onChange={(e) => table.setFilter("status", e.target.value)}
        >
          <option value="">All</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </Select>
      </div>

      <DataTable
        columns={columns}
        rows={table.rows}
        rowKey={(r) => r.id}
        loading={table.loading}
        error={table.error}
        onRetry={table.reload}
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
        title={editing ? `Supplier · ${editing.name}` : "Create supplier"}
      >
        <div className="p-4">
          <SupplierForm
            key={editing ? `edit-${editing.id}-${editing.variants?.length ?? 0}` : "create"}
            mode={editing ? "edit" : "create"}
            initial={editing}
            variantList={variantList}
            busy={busy}
            onSubmit={handleSubmit}
            onCancel={() => {
              setDrawerOpen(false);
              setEditing(null);
            }}
          />
        </div>
      </Drawer>
    </div>
  );
}
