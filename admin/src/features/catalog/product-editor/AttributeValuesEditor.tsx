import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { TagInput } from "@/components/forms/TagInput";
import type { CatalogAttribute } from "@/services/catalog";
import type { ProductAttributeValue } from "@/features/catalog/product-editor/model";

/**
 * Product-level descriptive attributes (e.g. Material: Cotton, Polyester).
 * Each attribute may carry several values; option attributes use their defined options,
 * free-text attributes take typed values. Uses the shared catalog attribute model.
 */
export function AttributeValuesEditor({
  attributes,
  values,
  onChange,
  excludeAttributeIds = [],
  onRefreshAttributes,
}: {
  attributes: CatalogAttribute[];
  values: ProductAttributeValue[];
  onChange: (next: ProductAttributeValue[]) => void;
  excludeAttributeIds?: number[];
  onRefreshAttributes?: () => Promise<void> | void;
}) {
  const [pending, setPending] = useState("");
  const assignedIds = useMemo(() => {
    const ids: number[] = [];
    for (const v of values) if (!ids.includes(v.attribute_id)) ids.push(v.attribute_id);
    return ids;
  }, [values]);
  const [extraIds, setExtraIds] = useState<number[]>([]);
  const shownIds = [...assignedIds, ...extraIds.filter((id) => !assignedIds.includes(id))];
  const available = attributes.filter(
    (a) => a.is_active !== false && !shownIds.includes(a.id) && !excludeAttributeIds.includes(a.id),
  );

  function setAttributeValues(attributeId: number, rows: ProductAttributeValue[]) {
    onChange([...values.filter((v) => v.attribute_id !== attributeId), ...rows]);
  }

  if (attributes.length === 0) {
    return (
      <p className="text-sm text-muted">
        No attributes are configured yet.{" "}
        <Link to="/commerce/catalog/attributes" className="font-semibold text-[var(--color-primary)]">
          Create attributes
        </Link>{" "}
        to describe products consistently.
      </p>
    );
  }

  return (
    <div className="space-y-3" data-testid="attribute-values-editor">
      {shownIds.length === 0 ? (
        <p className="text-sm text-muted">No attributes assigned. Add attributes such as material, compatibility or features.</p>
      ) : null}
      {shownIds.map((attributeId) => {
        const attr = attributes.find((a) => a.id === attributeId);
        if (!attr) return null;
        const rows = values.filter((v) => v.attribute_id === attributeId);
        const options = attr.options ?? [];
        return (
          <div key={attributeId} className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div>
                <span className="text-sm font-semibold">{attr.name}</span>
                {attr.group?.name ? <span className="ml-2 text-xs text-muted">{attr.group.name}</span> : null}
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="text-[var(--color-danger)]"
                onClick={() => {
                  setExtraIds((ids) => ids.filter((id) => id !== attributeId));
                  setAttributeValues(attributeId, []);
                }}
              >
                Remove attribute
              </Button>
            </div>
            {options.length > 0 ? (
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${attr.name} values`}>
                {options.map((o) => {
                  const on = rows.some((r) => r.attribute_option_id === o.id);
                  if (o.is_active === false && !on) return null;
                  return (
                    <button
                      key={o.id ?? o.value}
                      type="button"
                      aria-pressed={on}
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium admin-transition ${
                        on
                          ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                          : "border-[var(--color-border)] bg-white hover:border-[var(--color-primary)]"
                      }`}
                      onClick={() => {
                        if (o.id == null) return;
                        setAttributeValues(
                          attributeId,
                          on
                            ? rows.filter((r) => r.attribute_option_id !== o.id)
                            : [...rows, { attribute_id: attributeId, attribute_option_id: o.id, value_text: null }],
                        );
                      }}
                    >
                      {o.label}
                      {o.is_active === false ? " (disabled)" : ""}
                    </button>
                  );
                })}
              </div>
            ) : (
              <TagInput
                label={`${attr.name} values`}
                value={rows.map((r) => r.value_text ?? "").filter(Boolean)}
                maxLength={255}
                onChange={(next) =>
                  setAttributeValues(
                    attributeId,
                    next.map((t) => ({ attribute_id: attributeId, attribute_option_id: null, value_text: t })),
                  )
                }
              />
            )}
          </div>
        );
      })}
      {available.length > 0 ? (
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex min-w-[220px] flex-1 flex-col gap-1.5 text-sm">
            <span className="font-medium">Add attribute</span>
            <select
              className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3 py-2"
              value={pending}
              onChange={(e) => setPending(e.target.value)}
            >
              <option value="">Choose attribute…</option>
              {available.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                  {a.options?.length ? ` (${a.options.length} options)` : " (free text)"}
                </option>
              ))}
            </select>
          </label>
          <Button
            variant="secondary"
            disabled={!pending}
            onClick={() => {
              const id = Number(pending);
              if (id) setExtraIds((ids) => [...ids, id]);
              setPending("");
            }}
          >
            + Add attribute
          </Button>
        </div>
      ) : null}
      {onRefreshAttributes ? (
        <button
          type="button"
          className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
          onClick={() => void onRefreshAttributes()}
        >
          Refresh attribute list
        </button>
      ) : null}
    </div>
  );
}
