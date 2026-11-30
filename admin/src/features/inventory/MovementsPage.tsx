import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { buildListQuery, useServerTable } from "@/hooks/useServerTable";
import { unwrapList } from "@/lib/api-list";
import { unwrapPaginator } from "@/lib/paginator";
import {
  listMovements,
  listWarehouses,
  type InventoryMovement,
  type Warehouse,
} from "@/services/inventory";

export function MovementsPage() {
  const { pushToast } = useUi();
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);

  const table = useServerTable<InventoryMovement>({
    urlKey: "movements",
    defaultSort: "occurred_at",
    defaultDirection: "desc",
    defaultFilters: { warehouse_id: "", type: "" },
    fetchPage: async (query, signal) => {
      const qs = buildListQuery(query);
      const res = await listMovements(Object.fromEntries(new URLSearchParams(qs).entries()), {
        signal,
      });
      return unwrapPaginator<InventoryMovement>(res);
    },
  });

  useEffect(() => {
    void listWarehouses()
      .then((res) => setWarehouses(unwrapList<Warehouse>(res.data)))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (table.error) {
      pushToast({ title: "Movements load failed", description: table.error, tone: "error" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table.error]);

  const columns: Column<InventoryMovement>[] = [
    {
      id: "occurred",
      header: "Occurred",
      cell: (r) => (r.occurred_at ? new Date(r.occurred_at).toLocaleString() : "—"),
    },
    { id: "ref", header: "Ref", cell: (r) => <span className="font-mono text-xs">{r.movement_ref ?? `#${r.id}`}</span> },
    { id: "type", header: "Type", cell: (r) => r.type ?? "—" },
    { id: "variant", header: "Variant / SKU", cell: (r) => r.variant?.sku ?? r.product_variant_id ?? "—" },
    { id: "warehouse", header: "Warehouse", cell: (r) => r.warehouse?.name ?? r.warehouse_id ?? "—" },
    {
      id: "qty",
      header: "Delta → After",
      cell: (r) => (
        <span className="tabular-nums">
          {r.quantity_delta ?? 0} → {r.quantity_after ?? "—"}
        </span>
      ),
    },
    { id: "reason", header: "Reason", cell: (r) => r.reason_code ?? "—" },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[
          { label: "Inventory", to: "/commerce/inventory" },
          { label: "Movements" },
        ]}
        title="Stock movements"
        description="Immutable ledger of inventory quantity changes."
        actions={
          <Button variant="secondary" onClick={() => table.reload()}>
            Refresh
          </Button>
        }
      />

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <SearchInput
          label="Search ref, SKU, reason"
          value={table.search}
          onChange={(e) => table.setSearch(e.target.value)}
          placeholder="SKU or reason code"
        />
        <Select
          label="Warehouse"
          value={table.filters.warehouse_id}
          onChange={(e) => table.setFilter("warehouse_id", e.target.value)}
        >
          <option value="">All warehouses</option>
          {warehouses.map((w) => (
            <option key={w.id} value={String(w.id)}>
              {w.name}
            </option>
          ))}
        </Select>
        <Select
          label="Type"
          value={table.filters.type}
          onChange={(e) => table.setFilter("type", e.target.value)}
        >
          <option value="">All types</option>
          <option value="adjustment">Adjustment</option>
          <option value="receipt">Receipt</option>
          <option value="reservation">Reservation</option>
          <option value="fulfillment">Fulfillment</option>
          <option value="transfer_out">Transfer out</option>
          <option value="transfer_in">Transfer in</option>
          <option value="return_restock">Return restock</option>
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
    </div>
  );
}
