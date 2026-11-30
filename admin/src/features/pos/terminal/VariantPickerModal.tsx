import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { formatCount, formatMinor } from "@/lib/money";
import { getPosProduct, type PosProductDetail, type PosVariantOption } from "@/services/pos";
import { apiErrorText } from "./posUtils";

type Selection = Record<number, string>;

function matches(v: PosVariantOption, selection: Selection, skipAttr?: number): boolean {
  return Object.entries(selection).every(([attrId, key]) => {
    if (Number(attrId) === skipAttr) return true;
    return v.attributes.some((a) => a.attribute_id === Number(attrId) && a.value_key === key);
  });
}

export function VariantPickerModal({
  shiftId,
  productId,
  onClose,
  onAdd,
}: {
  shiftId: number;
  productId: number | null;
  onClose: () => void;
  onAdd: (variant: PosVariantOption, quantity: number) => Promise<void>;
}) {
  const [detail, setDetail] = useState<PosProductDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selection, setSelection] = useState<Selection>({});
  const [pickedId, setPickedId] = useState<number | null>(null);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (productId == null) return;
    let active = true;
    void Promise.resolve()
      .then(async () => {
        setDetail(null);
        setError(null);
        setSelection({});
        setPickedId(null);
        setQty(1);
        const res = await getPosProduct(shiftId, productId);
        if (active) setDetail(res.data);
      })
      .catch((err) => {
        if (active) setError(apiErrorText(err, "Could not load variants"));
      });
    return () => {
      active = false;
    };
  }, [shiftId, productId]);

  const axes = useMemo(() => detail?.axes ?? [], [detail]);
  const variants = useMemo(() => detail?.variants ?? [], [detail]);

  const selected: PosVariantOption | null = useMemo(() => {
    if (pickedId != null) return variants.find((v) => v.id === pickedId) ?? null;
    if (axes.length === 0 || Object.keys(selection).length < axes.length) return null;
    const hits = variants.filter((v) => matches(v, selection));
    return hits.length === 1 ? (hits[0] ?? null) : null;
  }, [pickedId, variants, axes, selection]);

  const optionState = (attrId: number, key: string): "ok" | "out" | "none" => {
    const candidates = variants.filter(
      (v) => matches(v, selection, attrId) && v.attributes.some((a) => a.attribute_id === attrId && a.value_key === key),
    );
    if (candidates.length === 0) return "none";
    return candidates.some((v) => v.available > 0) ? "ok" : "out";
  };

  const maxQty = selected?.available ?? 0;
  const canAdd = selected != null && selected.available > 0 && qty >= 1 && qty <= maxQty && !adding;

  return (
    <Modal open={productId != null} onClose={onClose} title={detail ? detail.name : "Choose variant"} size="lg">
      {error ? (
        <p role="alert" className="text-sm text-[var(--color-danger)]">
          {error}
        </p>
      ) : !detail ? (
        <div className="flex justify-center py-10">
          <Spinner label="Loading variants…" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-[180px_minmax(0,1fr)]">
          <div className="aspect-square overflow-hidden rounded-[var(--radius-md)] bg-[var(--color-surface-low)]">
            {(selected?.image_url ?? detail.image_url) ? (
              <img src={selected?.image_url ?? detail.image_url ?? ""} alt="" className="h-full w-full object-cover" />
            ) : null}
          </div>
          <div className="space-y-4">
            {axes.map((axis) => (
              <fieldset key={axis.attribute_id} className="space-y-1.5">
                <legend className="text-xs font-semibold uppercase tracking-wide text-muted">{axis.name}</legend>
                <div className="flex flex-wrap gap-1.5">
                  {axis.options.map((o) => {
                    const state = optionState(axis.attribute_id, o.value_key);
                    const active = selection[axis.attribute_id] === o.value_key;
                    return (
                      <button
                        key={o.value_key}
                        type="button"
                        aria-pressed={active}
                        disabled={state === "none"}
                        title={state === "out" ? "Out of stock" : state === "none" ? "Combination not offered" : undefined}
                        onClick={() => {
                          setPickedId(null);
                          setSelection((s) => {
                            const next = { ...s };
                            if (active) delete next[axis.attribute_id];
                            else next[axis.attribute_id] = o.value_key;
                            return next;
                          });
                          setQty(1);
                        }}
                        className={`rounded-[var(--radius-md)] border px-3 py-1.5 text-sm font-medium admin-transition disabled:cursor-not-allowed disabled:opacity-35 ${
                          active
                            ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                            : "border-[var(--color-border)] bg-white hover:border-[var(--color-primary)]/40"
                        } ${state === "out" ? "line-through decoration-[var(--color-danger)]" : ""}`}
                      >
                        {o.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                {axes.length > 0 ? "Available combinations" : "Variants"}
              </p>
              <ul className="max-h-52 divide-y divide-[var(--color-border)] overflow-y-auto rounded-[var(--radius-md)] border border-[var(--color-border)]">
                {variants.map((v) => {
                  const isSel = selected?.id === v.id;
                  return (
                    <li key={v.id}>
                      <button
                        type="button"
                        disabled={v.available <= 0}
                        onClick={() => {
                          setPickedId(v.id);
                          const next: Selection = {};
                          v.attributes.forEach((a) => {
                            next[a.attribute_id] = a.value_key;
                          });
                          setSelection(next);
                          setQty(1);
                        }}
                        className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50 ${
                          isSel ? "bg-[var(--color-primary-soft)]" : "hover:bg-[var(--color-surface-low)]"
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{v.label ?? v.name ?? v.sku}</span>
                          <span className="block text-[11px] text-muted">{v.sku}</span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block font-semibold">{formatMinor(v.price_amount_minor)}</span>
                          <span
                            className={`block text-[11px] ${v.available > 0 ? "text-[var(--color-success)]" : "text-[var(--color-danger)]"}`}
                          >
                            {v.available > 0 ? `${formatCount(v.available)} in stock` : "Out of stock"}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[var(--color-border)] pt-3">
              <div className="text-sm" aria-live="polite">
                {selected ? (
                  <>
                    <p className="font-semibold">{selected.label ?? selected.sku}</p>
                    <p className="text-muted">
                      {selected.sku} · {formatMinor(selected.price_amount_minor)} ·{" "}
                      {selected.available > 0 ? `${formatCount(selected.available)} available` : "out of stock"}
                    </p>
                  </>
                ) : (
                  <p className="text-muted">Select {axes.map((a) => a.name.toLowerCase()).join(" and ") || "a variant"}.</p>
                )}
              </div>
              <div className="flex items-end gap-2">
                <label className="flex flex-col gap-1 text-xs font-medium">
                  Qty
                  <input
                    type="number"
                    min={1}
                    max={maxQty || 1}
                    value={qty}
                    disabled={!selected}
                    onChange={(e) => setQty(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                    className="w-20 rounded-[var(--radius-md)] border border-[var(--color-border)] px-2 py-1.5 text-sm"
                  />
                </label>
                <Button
                  disabled={!canAdd}
                  onClick={() => {
                    if (!selected) return;
                    setAdding(true);
                    void onAdd(selected, qty).finally(() => setAdding(false));
                  }}
                >
                  {adding ? "Adding…" : "Add to cart"}
                </Button>
              </div>
            </div>
            {selected && qty > maxQty ? (
              <p className="text-xs text-[var(--color-danger)]">Only {formatCount(maxQty)} available at this register.</p>
            ) : null}
          </div>
        </div>
      )}
    </Modal>
  );
}
