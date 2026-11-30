import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import type { GalleryItem } from "@/components/media/galleryModel";
import type { CatalogAttribute } from "@/services/catalog";
import type { Warehouse } from "@/services/inventory";
import {
  MAX_GENERATED_VARIANTS,
  countCombinations,
  emptyVariantRow,
  generateCombinations,
  normalizeDefault,
  optionLabel,
  slugify,
  type EditorIssue,
  type VariantAxis,
  type VariantRow,
} from "@/features/catalog/product-editor/model";

const cellInput =
  "w-full min-w-0 rounded border border-[var(--color-border)] bg-white px-2 py-1 text-xs tabular-nums focus:border-[var(--color-primary)]";

function errorClass(has: boolean) {
  return has ? " !border-[var(--color-danger)] bg-red-50" : "";
}

export function WarehousePicker({
  warehouses,
  value,
  onChange,
  canManageStock,
}: {
  warehouses: Warehouse[];
  value: string;
  onChange: (id: string) => void;
  canManageStock: boolean;
}) {
  if (!canManageStock) {
    return (
      <p className="text-xs text-muted">
        Stock is managed in Inventory. You need the inventory.manage permission to post stock from this screen.
      </p>
    );
  }
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">Stock warehouse</span>
      <select
        aria-label="Stock warehouse"
        className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3 py-2 text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Choose warehouse…</option>
        {warehouses.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name}
            {w.code ? ` (${w.code})` : ""}
          </option>
        ))}
      </select>
      <span className="text-xs text-muted">
        Quantities post as inventory adjustments (reason: opening stock / manual adjustment). Large changes may need approval.
      </span>
    </label>
  );
}

export function VariantManager({
  attributes,
  rows,
  onRowsChange,
  axes,
  onAxesChange,
  galleryItems,
  onPickImage,
  onDeletePersisted,
  issues,
  productName,
  canManageStock,
  warehouses,
  warehouseId,
  onWarehouseChange,
  onRefreshAttributes,
}: {
  attributes: CatalogAttribute[];
  rows: VariantRow[];
  onRowsChange: (rows: VariantRow[]) => void;
  axes: VariantAxis[];
  onAxesChange: (axes: VariantAxis[]) => void;
  galleryItems: GalleryItem[];
  onPickImage: (rowKey: string) => void;
  onDeletePersisted: (row: VariantRow) => void;
  issues: EditorIssue[];
  productName: string;
  canManageStock: boolean;
  warehouses: Warehouse[];
  warehouseId: string;
  onWarehouseChange: (id: string) => void;
  onRefreshAttributes?: () => Promise<void> | void;
}) {
  const optionAttributes = attributes.filter((a) => (a.options?.length ?? 0) > 0 && a.is_active !== false);
  const [pendingAxis, setPendingAxis] = useState("");
  const [genDefaults, setGenDefaults] = useState({ skuBase: "", regular: "", sale: "", cost: "", weight: "" });
  const [genMessage, setGenMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulk, setBulk] = useState({ regular: "", sale: "", cost: "", stock: "", status: "" });

  const combos = countCombinations(axes);
  const issueByField = useMemo(() => {
    const map = new Map<string, string>();
    for (const i of issues) if (i.field && !map.has(i.field)) map.set(i.field, i.message);
    return map;
  }, [issues]);

  function patchRow(key: string, patch: Partial<VariantRow>) {
    onRowsChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function generate() {
    const skuBase = genDefaults.skuBase.trim() || slugify(productName).toUpperCase().slice(0, 24) || "SKU";
    const result = generateCombinations(axes, attributes, rows, { ...genDefaults, skuBase });
    if (result.error) {
      setGenMessage({ tone: "error", text: result.error });
      return;
    }
    if (result.rows.length === 0) {
      setGenMessage({ tone: "info", text: "Every selected combination already exists — nothing new to generate." });
      return;
    }
    // A blank placeholder row (no SKU, no options) is replaced by the generated set.
    const kept = rows.filter((r) => r.id != null || r.options.length > 0 || r.sku.trim());
    onRowsChange(normalizeDefault([...kept, ...result.rows]));
    setGenMessage({
      tone: "info",
      text: `Generated ${result.rows.length} variant${result.rows.length === 1 ? "" : "s"}${
        result.skipped ? ` · ${result.skipped} existing combination${result.skipped === 1 ? "" : "s"} skipped` : ""
      }. Review SKUs and prices below.`,
    });
  }

  function applyBulk() {
    const targets = new Set(selected);
    onRowsChange(
      rows.map((r) => {
        if (!targets.has(r.key)) return r;
        return {
          ...r,
          ...(bulk.regular.trim() ? { regular: bulk.regular.trim() } : {}),
          ...(bulk.sale.trim() ? { sale: bulk.sale.trim() === "-" ? "" : bulk.sale.trim() } : {}),
          ...(bulk.cost.trim() ? { cost: bulk.cost.trim() } : {}),
          ...(bulk.stock.trim() ? { stockQty: bulk.stock.trim() } : {}),
          ...(bulk.status ? { status: bulk.status } : {}),
        };
      }),
    );
    setBulk({ regular: "", sale: "", cost: "", stock: "", status: "" });
  }

  const allSelected = rows.length > 0 && selected.length === rows.length;
  const unsavedSelected = rows.filter((r) => selected.includes(r.key) && r.id == null);

  return (
    <div className="space-y-4" data-testid="variant-manager">
      <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">Variant options</h3>
            <p className="text-xs text-muted">Pick the attributes that vary (e.g. Color, Size) and the values you sell.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {onRefreshAttributes ? (
              <button
                type="button"
                className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
                onClick={() => void onRefreshAttributes()}
              >
                Refresh attribute list
              </button>
            ) : null}
            <Link to="/commerce/catalog/attributes" className="text-xs font-semibold text-[var(--color-primary)]">
              {optionAttributes.length === 0 ? "Create attributes with options →" : "Manage attributes →"}
            </Link>
          </div>
        </div>
        {axes.map((axis) => {
          const attr = attributes.find((a) => a.id === axis.attribute_id);
          if (!attr) return null;
          return (
            <div key={axis.attribute_id} className="rounded border border-[var(--color-border)] bg-[var(--color-surface-low)] p-2">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide">{attr.name}</span>
                <button
                  type="button"
                  className="text-xs text-[var(--color-danger)] hover:underline"
                  onClick={() => onAxesChange(axes.filter((a) => a.attribute_id !== axis.attribute_id))}
                >
                  Remove option
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${attr.name} variant values`}>
                {(attr.options ?? []).map((o) => {
                  if (o.id == null) return null;
                  const on = axis.option_ids.includes(o.id);
                  if (o.is_active === false && !on) return null;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      aria-pressed={on}
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                        on ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white" : "border-[var(--color-border)] bg-white"
                      }`}
                      onClick={() =>
                        onAxesChange(
                          axes.map((a) =>
                            a.attribute_id === axis.attribute_id
                              ? { ...a, option_ids: on ? a.option_ids.filter((x) => x !== o.id) : [...a.option_ids, o.id!] }
                              : a,
                          ),
                        )
                      }
                    >
                      {o.label}
                      {o.is_active === false ? " (disabled)" : ""}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        {optionAttributes.some((a) => !axes.some((x) => x.attribute_id === a.id)) ? (
          <div className="flex flex-wrap items-end gap-2">
            <select
              aria-label="Add variant option"
              className="min-w-[200px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3 py-1.5 text-sm"
              value={pendingAxis}
              onChange={(e) => setPendingAxis(e.target.value)}
            >
              <option value="">Add option (attribute)…</option>
              {optionAttributes
                .filter((a) => !axes.some((x) => x.attribute_id === a.id))
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                    {a.is_variant_axis ? " · variant axis" : ""}
                  </option>
                ))}
            </select>
            <Button
              size="sm"
              variant="secondary"
              disabled={!pendingAxis}
              onClick={() => {
                onAxesChange([...axes, { attribute_id: Number(pendingAxis), option_ids: [] }]);
                setPendingAxis("");
              }}
            >
              + Add option
            </Button>
          </div>
        ) : null}

        {axes.length > 0 ? (
          <div className="grid gap-2 border-t border-[var(--color-border)] pt-3 sm:grid-cols-3 lg:grid-cols-6">
            <label className="flex flex-col gap-1 text-xs sm:col-span-2">
              <span className="font-medium">SKU prefix</span>
              <input
                className={cellInput}
                placeholder={slugify(productName).toUpperCase().slice(0, 24) || "SKU"}
                value={genDefaults.skuBase}
                onChange={(e) => setGenDefaults((d) => ({ ...d, skuBase: e.target.value }))}
              />
            </label>
            {(
              [
                ["regular", "Regular price"],
                ["sale", "Sale price"],
                ["cost", "Cost"],
                ["weight", "Weight (g)"],
              ] as const
            ).map(([k, l]) => (
              <label key={k} className="flex flex-col gap-1 text-xs">
                <span className="font-medium">{l}</span>
                <input
                  className={cellInput}
                  inputMode="decimal"
                  value={genDefaults[k]}
                  onChange={(e) => setGenDefaults((d) => ({ ...d, [k]: e.target.value }))}
                />
              </label>
            ))}
            <div className="flex flex-wrap items-center gap-2 sm:col-span-3 lg:col-span-6">
              <Button disabled={combos === 0 || combos > MAX_GENERATED_VARIANTS} onClick={generate}>
                Generate variants
              </Button>
              <span className={`text-xs ${combos > MAX_GENERATED_VARIANTS ? "font-semibold text-[var(--color-danger)]" : "text-muted"}`}>
                {combos === 0
                  ? "Select values to see how many variants will be created."
                  : `${combos} combination${combos === 1 ? "" : "s"}${
                      combos > MAX_GENERATED_VARIANTS ? ` — limit is ${MAX_GENERATED_VARIANTS}` : ""
                    } · existing combinations are skipped`}
              </span>
            </div>
          </div>
        ) : null}
        {genMessage ? (
          <p role={genMessage.tone === "error" ? "alert" : "status"} className={`text-xs ${genMessage.tone === "error" ? "font-semibold text-[var(--color-danger)]" : "text-[var(--color-primary)]"}`}>
            {genMessage.text}
          </p>
        ) : null}
      </div>

      <WarehousePicker warehouses={warehouses} value={warehouseId} onChange={onWarehouseChange} canManageStock={canManageStock} />
      {issueByField.get("warehouse") ? (
        <p role="alert" className="text-xs font-medium text-[var(--color-danger)]">{issueByField.get("warehouse")}</p>
      ) : null}

      {selected.length > 0 ? (
        <div className="flex flex-wrap items-end gap-2 rounded-[var(--radius-md)] border border-[var(--color-primary)]/40 bg-[var(--color-primary)]/5 p-2" aria-label="Bulk edit variants">
          <span className="self-center text-xs font-semibold">{selected.length} selected</span>
          {(
            [
              ["regular", "Regular"],
              ["sale", "Sale (- clears)"],
              ["cost", "Cost"],
              ["stock", canManageStock ? "Stock qty" : ""],
            ] as const
          )
            .filter(([, l]) => l)
            .map(([k, l]) => (
              <label key={k} className="flex w-28 flex-col gap-0.5 text-[11px]">
                <span>{l}</span>
                <input className={cellInput} value={bulk[k]} onChange={(e) => setBulk((b) => ({ ...b, [k]: e.target.value }))} />
              </label>
            ))}
          <label className="flex w-32 flex-col gap-0.5 text-[11px]">
            <span>Status</span>
            <select className={cellInput} value={bulk.status} onChange={(e) => setBulk((b) => ({ ...b, status: e.target.value }))}>
              <option value="">—</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="discontinued">Discontinued</option>
            </select>
          </label>
          <Button size="sm" onClick={applyBulk}>
            Apply to selected
          </Button>
          {unsavedSelected.length > 0 ? (
            <Button
              size="sm"
              variant="ghost"
              className="text-[var(--color-danger)]"
              onClick={() => {
                const drop = new Set(unsavedSelected.map((r) => r.key));
                onRowsChange(normalizeDefault(rows.filter((r) => !drop.has(r.key))));
                setSelected((s) => s.filter((k) => !drop.has(k)));
              }}
            >
              Remove {unsavedSelected.length} unsaved
            </Button>
          ) : null}
          <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
            Clear selection
          </Button>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border)]" data-testid="variant-table-scroll">
        <table className="w-full min-w-[980px] text-xs">
          <thead className="bg-[var(--color-surface-low)] text-left text-[11px] uppercase tracking-wide text-muted">
            <tr>
              <th className="w-8 px-2 py-2">
                <input
                  type="checkbox"
                  aria-label="Select all variants"
                  checked={allSelected}
                  onChange={() => setSelected(allSelected ? [] : rows.map((r) => r.key))}
                />
              </th>
              <th className="w-16 px-2 py-2">Image</th>
              <th className="px-2 py-2">Variant</th>
              <th className="w-36 px-2 py-2">SKU</th>
              <th className="w-24 px-2 py-2">Price</th>
              <th className="w-24 px-2 py-2">Sale</th>
              <th className="w-24 px-2 py-2">Cost</th>
              <th className="w-32 px-2 py-2">Stock</th>
              <th className="w-28 px-2 py-2">Status</th>
              <th className="w-28 px-2 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-3 py-6 text-center text-muted">
                  No variants yet. Choose options above and generate them, or add one manually.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const image = galleryItems.find((g) => g.variantKey === row.key);
                const err = (f: string) => issueByField.get(`${row.key}.${f}`);
                const rowErrors = ["sku", "name", "regular", "sale", "cost", "stock", "options", "sale_ends_at", "weight"]
                  .map(err)
                  .filter(Boolean) as string[];
                return (
                  <tr key={row.key} className={`border-t border-[var(--color-border)] align-top ${rowErrors.length ? "bg-red-50/40" : ""}`} data-testid="variant-row">
                    <td className="px-2 py-2">
                      <input
                        type="checkbox"
                        aria-label={`Select ${row.name || row.sku}`}
                        checked={selected.includes(row.key)}
                        onChange={() =>
                          setSelected((s) => (s.includes(row.key) ? s.filter((k) => k !== row.key) : [...s, row.key]))
                        }
                      />
                    </td>
                    <td className="px-2 py-2">
                      <button
                        type="button"
                        aria-label={`Set image for ${row.name || row.sku}`}
                        className="block h-12 w-12 overflow-hidden rounded border border-dashed border-[var(--color-border)] bg-[var(--color-surface-low)] text-[10px] text-muted hover:border-[var(--color-primary)]"
                        onClick={() => onPickImage(row.key)}
                      >
                        {image?.previewUrl ? <img src={image.previewUrl} alt={image.alt || row.name} className="h-full w-full object-cover" /> : "+ Img"}
                      </button>
                    </td>
                    <td className="px-2 py-2">
                      <input
                        aria-label="Variant name"
                        className={cellInput + errorClass(Boolean(err("name")))}
                        value={row.name}
                        onChange={(e) => patchRow(row.key, { name: e.target.value })}
                      />
                      {row.options.length ? (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {row.options.map((o) => {
                            const attr = attributes.find((a) => a.id === o.attribute_id);
                            return (
                              <span key={o.attribute_id} className="rounded bg-[var(--color-surface-low)] px-1.5 py-0.5 text-[10px]">
                                {attr?.name ?? "Option"}: {optionLabel(attributes, o)}
                              </span>
                            );
                          })}
                        </div>
                      ) : null}
                      <label className="mt-1 flex items-center gap-1 text-[10px] text-muted">
                        <input
                          type="radio"
                          name="default-variant"
                          checked={row.is_default}
                          onChange={() => onRowsChange(rows.map((r) => ({ ...r, is_default: r.key === row.key })))}
                        />
                        Default variant
                      </label>
                      {rowErrors.length ? (
                        <ul role="alert" className="mt-1 space-y-0.5 text-[10px] font-medium text-[var(--color-danger)]">
                          {rowErrors.map((m) => (
                            <li key={m}>{m.replace(/^Variant [^:]+: /, "")}</li>
                          ))}
                        </ul>
                      ) : null}
                    </td>
                    <td className="px-2 py-2">
                      <input
                        aria-label="Variant SKU"
                        className={cellInput + errorClass(Boolean(err("sku")))}
                        value={row.sku}
                        onChange={(e) => patchRow(row.key, { sku: e.target.value.toUpperCase() })}
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        aria-label="Variant regular price"
                        inputMode="decimal"
                        className={cellInput + errorClass(Boolean(err("regular")))}
                        value={row.regular}
                        onChange={(e) => patchRow(row.key, { regular: e.target.value })}
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        aria-label="Variant sale price"
                        inputMode="decimal"
                        className={cellInput + errorClass(Boolean(err("sale")))}
                        value={row.sale}
                        onChange={(e) => patchRow(row.key, { sale: e.target.value })}
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        aria-label="Variant cost"
                        inputMode="decimal"
                        className={cellInput + errorClass(Boolean(err("cost")))}
                        value={row.cost}
                        onChange={(e) => patchRow(row.key, { cost: e.target.value })}
                      />
                    </td>
                    <td className="px-2 py-2">
                      {row.id != null ? (
                        <div className="mb-1 text-[10px] text-muted">
                          Available: <span className="font-semibold text-[var(--color-text-primary)]">{row.stockAvailable ?? 0}</span>
                        </div>
                      ) : null}
                      <input
                        aria-label={row.id != null ? "Stock adjustment" : "Opening stock"}
                        inputMode="numeric"
                        disabled={!canManageStock}
                        placeholder={row.id != null ? "± adjust" : "Opening qty"}
                        className={cellInput + errorClass(Boolean(err("stock")))}
                        value={row.stockQty}
                        onChange={(e) => patchRow(row.key, { stockQty: e.target.value })}
                      />
                    </td>
                    <td className="px-2 py-2">
                      <select
                        aria-label="Variant status"
                        className={cellInput}
                        value={row.status}
                        onChange={(e) => patchRow(row.key, { status: e.target.value })}
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="discontinued">Discontinued</option>
                      </select>
                    </td>
                    <td className="px-2 py-2 text-right">
                      {row.id == null ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-[var(--color-danger)]"
                          onClick={() => onRowsChange(normalizeDefault(rows.filter((r) => r.key !== row.key)))}
                        >
                          Remove
                        </Button>
                      ) : (
                        <Button size="sm" variant="ghost" className="text-[var(--color-danger)]" onClick={() => onDeletePersisted(row)}>
                          Delete
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onRowsChange(normalizeDefault([...rows, emptyVariantRow({ name: "" })]))}
        >
          + Add variant manually
        </Button>
        <span className="self-center text-xs text-muted">
          Variants referenced by orders cannot be deleted — set them to Discontinued instead.
        </span>
      </div>
    </div>
  );
}
