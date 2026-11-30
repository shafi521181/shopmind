import { Input } from "@/components/ui/Input";
import type { Warehouse } from "@/services/inventory";
import { joinPrice, type EditorIssue, type VariantRow } from "@/features/catalog/product-editor/model";
import { WarehousePicker } from "@/features/catalog/product-editor/VariantManager";
import { formatMinor } from "@/lib/money";

/** Pricing, SKU and stock for a simple product (backed by its single default variant). */
export function PriceStockSection({
  row,
  onRowChange,
  lowStockThreshold,
  onLowStockChange,
  issues,
  canManageStock,
  warehouses,
  warehouseId,
  onWarehouseChange,
}: {
  row: VariantRow;
  onRowChange: (patch: Partial<VariantRow>) => void;
  lowStockThreshold: string;
  onLowStockChange: (v: string) => void;
  issues: EditorIssue[];
  canManageStock: boolean;
  warehouses: Warehouse[];
  warehouseId: string;
  onWarehouseChange: (id: string) => void;
}) {
  const err = (f: string) => issues.find((i) => i.field === `${row.key}.${f}`)?.message;
  const { price_amount_minor: price } = joinPrice(row.regular, row.sale);
  const cost = row.cost.trim() ? Math.round(Number(row.cost) * 100) : null;
  const margin = cost != null && price > 0 && Number.isFinite(cost) ? (((price - cost) / price) * 100).toFixed(1) : null;

  return (
    <div className="space-y-4" data-testid="price-stock-section">
      <div className="grid gap-3 md:grid-cols-3">
        <Input label="SKU *" value={row.sku} error={err("sku")} onChange={(e) => onRowChange({ sku: e.target.value.toUpperCase() })} />
        <Input label="Barcode (GTIN/EAN)" value={row.barcode} onChange={(e) => onRowChange({ barcode: e.target.value })} />
        <Input label="Weight (g)" inputMode="numeric" value={row.weight} error={err("weight")} onChange={(e) => onRowChange({ weight: e.target.value })} />
        <Input
          label="Regular price (BDT) *"
          inputMode="decimal"
          value={row.regular}
          error={err("regular")}
          onChange={(e) => onRowChange({ regular: e.target.value })}
        />
        <Input
          label="Sale price (BDT)"
          inputMode="decimal"
          hint="Leave empty when not on sale."
          value={row.sale}
          error={err("sale")}
          onChange={(e) => onRowChange({ sale: e.target.value })}
        />
        <Input
          label="Cost price (BDT)"
          inputMode="decimal"
          hint={margin != null ? `Margin ${margin}% at ${formatMinor(price, "BDT")}` : "Internal only — never shown to shoppers."}
          value={row.cost}
          error={err("cost")}
          onChange={(e) => onRowChange({ cost: e.target.value })}
        />
        <Input
          label="Sale starts"
          type="datetime-local"
          value={row.sale_starts_at}
          onChange={(e) => onRowChange({ sale_starts_at: e.target.value })}
        />
        <Input
          label="Sale ends"
          type="datetime-local"
          value={row.sale_ends_at}
          error={err("sale_ends_at")}
          onChange={(e) => onRowChange({ sale_ends_at: e.target.value })}
        />
        <Input
          label="Low-stock threshold"
          inputMode="numeric"
          value={lowStockThreshold}
          onChange={(e) => onLowStockChange(e.target.value)}
        />
      </div>
      <div className="grid gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] p-3 md:grid-cols-2">
        <WarehousePicker warehouses={warehouses} value={warehouseId} onChange={onWarehouseChange} canManageStock={canManageStock} />
        <div className="space-y-1">
          {row.id != null ? (
            <p className="text-sm">
              Available now: <span className="font-semibold tabular-nums">{row.stockAvailable ?? 0}</span>
            </p>
          ) : null}
          <Input
            label={row.id != null ? "Adjust stock by (±)" : "Opening stock quantity"}
            inputMode="numeric"
            disabled={!canManageStock}
            placeholder={row.id != null ? "e.g. 10 or -2" : "e.g. 25"}
            value={row.stockQty}
            error={err("stock") ?? issues.find((i) => i.field === "warehouse")?.message}
            onChange={(e) => onRowChange({ stockQty: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}
