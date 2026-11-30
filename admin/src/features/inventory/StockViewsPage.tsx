import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { buildListQuery, useServerTable } from "@/hooks/useServerTable";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator } from "@/lib/paginator";
import {
  exportBalances,
  listBalances,
  listWarehouses,
  updateReorder,
  type InventoryBalance,
  type Warehouse,
} from "@/services/inventory";

function onHand(b: InventoryBalance): number {
  return Number(b.classifications?.on_hand ?? 0);
}

function reserved(b: InventoryBalance): number {
  return Number(b.classifications?.reserved ?? 0);
}

export function StockViewsPage() {
  const { pushToast } = useUi();
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [editId, setEditId] = useState<number | null>(null);
  const [reorderPoint, setReorderPoint] = useState("");
  const [reorderQty, setReorderQty] = useState("");

  const table = useServerTable<InventoryBalance>({
    urlKey: "stock",
    defaultSort: "id",
    defaultDirection: "desc",
    defaultFilters: { warehouse_id: "", stock_status: "" },
    fetchPage: async (query, signal) => {
      const qs = buildListQuery(query);
      const res = await listBalances(Object.fromEntries(new URLSearchParams(qs).entries()), {
        signal,
      });
      return unwrapPaginator<InventoryBalance>(res);
    },
  });

  useEffect(() => {
    void listWarehouses()
      .then((res) => setWarehouses(unwrapList<Warehouse>(res.data)))
      .catch(() => undefined);
  }, []);

  const columns = useMemo<Column<InventoryBalance>[]>(
    () => [
      {
        id: "variant",
        header: "SKU / Product",
        cell: (r) => (
          <div>
            <p className="font-semibold">{r.variant?.sku ?? `#${r.product_variant_id}`}</p>
            <p className="text-xs text-muted">
              {r.variant?.product?.name ?? r.variant?.name ?? "Variant"}
            </p>
          </div>
        ),
      },
      {
        id: "warehouse",
        header: "Warehouse",
        cell: (r) => r.warehouse?.name ?? `#${r.warehouse_id}`,
      },
      {
        id: "on_hand",
        header: "On hand / Reserved / Avail",
        sortable: true,
        cell: (r) => {
          const avail = r.available ?? onHand(r) - reserved(r);
          return (
            <div className="flex items-center gap-2 text-xs tabular-nums">
              <span>On hand: {onHand(r)}</span>
              <span>Res: {reserved(r)}</span>
              <StatusBadge status={avail <= 0 ? "out_of_stock" : avail <= (r.reorder_point ?? 5) ? "low_stock" : "in_stock"} />
              <span className="font-semibold">{avail} avail</span>
            </div>
          );
        },
      },
      {
        id: "reorder",
        header: "Reorder pt / qty",
        cell: (r) => `${r.reorder_point ?? "—"} / ${r.reorder_quantity ?? "—"}`,
      },
      {
        id: "actions",
        header: "Actions",
        cell: (r) => (
          <Button
            variant="secondary"
            className="!px-2 !py-1 text-xs"
            onClick={() => {
              setEditId(r.id);
              setReorderPoint(String(r.reorder_point ?? ""));
              setReorderQty(String(r.reorder_quantity ?? ""));
            }}
          >
            Set reorder
          </Button>
        ),
      },
    ],
    [],
  );

  async function saveReorder() {
    if (editId == null) return;
    try {
      await updateReorder(editId, {
        reorder_point: reorderPoint === "" ? null : Number(reorderPoint),
        reorder_quantity: reorderQty === "" ? null : Number(reorderQty),
      });
      pushToast({ title: "Reorder thresholds saved", tone: "success" });
      setEditId(null);
      table.reload();
    } catch (err) {
      pushToast({ title: "Reorder update failed", description: errorMessage(err), tone: "error" });
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[
          { label: "Inventory", to: "/commerce/inventory" },
          { label: "SKU stock" },
        ]}
        title="SKU stock balances"
        description="Authoritative warehouse balances (available = on_hand − reserved)."
        actions={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() =>
                void exportBalances(table.filters).then((res) => {
                  const list = Array.isArray(res.data) ? res.data : [];
                  const header = ["id", "sku", "warehouse", "on_hand", "reserved", "available", "reorder_point"];
                  const lines = [
                    header.join(","),
                    ...list.map((b) =>
                      [
                        b.id,
                        JSON.stringify(b.variant?.sku ?? b.product_variant_id),
                        JSON.stringify(b.warehouse?.name ?? b.warehouse_id),
                        onHand(b),
                        reserved(b),
                        b.available ?? onHand(b) - reserved(b),
                        b.reorder_point ?? "",
                      ].join(","),
                    ),
                  ];
                  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "shopmind-inventory-balances.csv";
                  a.click();
                  URL.revokeObjectURL(url);
                })
              }
            >
              Export CSV
            </Button>
            <Button variant="secondary" onClick={() => table.reload()}>
              Refresh
            </Button>
          </div>
        }
      />

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <SearchInput
          label="Search SKU or product"
          value={table.search}
          onChange={(e) => table.setSearch(e.target.value)}
          placeholder="SKU, variant, product name"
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
          label="Stock status"
          value={table.filters.stock_status}
          onChange={(e) => table.setFilter("stock_status", e.target.value)}
        >
          <option value="">All</option>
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

      {editId != null ? (
        <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
          <Input
            label="Reorder point"
            type="number"
            value={reorderPoint}
            onChange={(e) => setReorderPoint(e.target.value)}
          />
          <Input
            label="Reorder quantity"
            type="number"
            value={reorderQty}
            onChange={(e) => setReorderQty(e.target.value)}
          />
          <div className="flex items-end gap-2">
            <Button onClick={() => void saveReorder()}>Save</Button>
            <Button variant="ghost" onClick={() => setEditId(null)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
