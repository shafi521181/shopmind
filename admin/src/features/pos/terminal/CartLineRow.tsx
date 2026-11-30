import { useState } from "react";
import { formatCount, formatMinor } from "@/lib/money";
import type { PosCartLine } from "@/services/pos";

export function CartLineRow({
  line,
  disabled,
  onQuantity,
  onRemove,
}: {
  line: PosCartLine;
  disabled?: boolean;
  onQuantity: (line: PosCartLine, quantity: number) => Promise<void>;
  onRemove: (line: PosCartLine) => Promise<void>;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? String(line.quantity);
  const available = line.available ?? null;
  const overStock = available != null && line.quantity > available;
  const maxQty = available ?? 9999;

  const commit = () => {
    if (draft == null) return;
    const next = Math.floor(Number(draft));
    setDraft(null);
    if (!Number.isFinite(next) || next < 1 || next === line.quantity) return;
    void onQuantity(line, next);
  };

  return (
    <li className="flex gap-2.5 py-2.5" data-testid={`cart-line-${line.sku}`}>
      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-[var(--radius-sm)] bg-[var(--color-surface-low)]">
        {line.image_url ? <img src={line.image_url} alt="" className="h-full w-full object-cover" /> : null}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold" title={line.product_name ?? line.name_snapshot}>
              {line.product_name ?? line.name_snapshot}
            </p>
            <p className="truncate text-[11px] text-muted">
              {[line.variant_label, line.sku].filter(Boolean).join(" · ")}
            </p>
          </div>
          <button
            type="button"
            aria-label={`Remove ${line.sku}`}
            disabled={disabled}
            onClick={() => void onRemove(line)}
            className="rounded-[var(--radius-sm)] px-1.5 text-lg leading-none text-muted hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] disabled:opacity-40"
          >
            ×
          </button>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center rounded-[var(--radius-md)] border border-[var(--color-border)]">
            <button
              type="button"
              aria-label={`Decrease ${line.sku}`}
              disabled={disabled || line.quantity <= 1}
              onClick={() => void onQuantity(line, line.quantity - 1)}
              className="px-2 py-0.5 text-sm font-bold disabled:opacity-30"
            >
              −
            </button>
            <input
              aria-label={`Quantity for ${line.sku}`}
              inputMode="numeric"
              value={shown}
              disabled={disabled}
              onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commit();
                }
              }}
              className="w-10 border-x border-[var(--color-border)] py-0.5 text-center text-sm tabular-nums"
            />
            <button
              type="button"
              aria-label={`Increase ${line.sku}`}
              disabled={disabled || line.quantity >= maxQty}
              onClick={() => void onQuantity(line, line.quantity + 1)}
              className="px-2 py-0.5 text-sm font-bold disabled:opacity-30"
            >
              +
            </button>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold tabular-nums">{formatMinor(line.line_total_amount_minor)}</p>
            <p className="text-[11px] text-muted tabular-nums">{formatMinor(line.unit_price_amount_minor)} each</p>
          </div>
        </div>
        {overStock ? (
          <p className="mt-1 text-[11px] font-medium text-[var(--color-danger)]">
            Only {formatCount(available)} in stock — reduce quantity before checkout.
          </p>
        ) : line.sellable === false ? (
          <p className="mt-1 text-[11px] font-medium text-[var(--color-danger)]">No longer available for sale — remove this line.</p>
        ) : null}
      </div>
    </li>
  );
}
