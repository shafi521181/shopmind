import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { SearchInput } from "@/components/ui/SearchInput";
import { useUi } from "@/context/UiContext";
import { hasValueList, kindLabel, kindOf, translationsPayload } from "@/features/catalog/attributes/attributeKinds";
import { errorMessage } from "@/lib/errors";
import {
  createAttributeValue,
  deleteAttributeValue,
  listAttributeValues,
  reorderAttributeValues,
  updateAttributeValue,
  type AttributeValuesPayload,
  type CatalogAttributeValue,
} from "@/services/catalog";

const LABEL_INPUT_ID = "attribute-value-label";

function usageCount(v: CatalogAttributeValue): number {
  return Math.max(v.products_count ?? 0, v.variants_count ?? 0);
}

function usageText(v: CatalogAttributeValue): string {
  const variants = v.variants_count ?? 0;
  const products = v.products_count ?? 0;
  if (!variants && !products) return "Not used";
  if (variants) return `${variants} variant${variants === 1 ? "" : "s"}`;
  return `${products} product${products === 1 ? "" : "s"}`;
}

export function AttributeValuesPage() {
  const { attributeId = "" } = useParams();
  const { pushToast } = useUi();
  const [data, setData] = useState<AttributeValuesPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [label, setLabel] = useState("");
  const [labelBn, setLabelBn] = useState("");
  const [code, setCode] = useState("");
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<CatalogAttributeValue | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await listAttributeValues(attributeId);
      setData(res.data);
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [attributeId]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const values = useMemo(() => data?.values ?? [], [data]);
  const shown = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return values;
    return values.filter(
      (v) => v.label.toLowerCase().includes(q) || v.value.includes(q) || (v.label_translations?.bn ?? "").includes(filter.trim()),
    );
  }, [values, filter]);
  const editing = editingId != null ? values.find((v) => v.id === editingId) ?? null : null;

  function focusLabel() {
    requestAnimationFrame(() => document.getElementById(LABEL_INPUT_ID)?.focus());
  }

  function resetForm() {
    setEditingId(null);
    setLabel("");
    setLabelBn("");
    setCode("");
    setActive(true);
    setFormError(null);
  }

  function startEdit(v: CatalogAttributeValue) {
    setEditingId(v.id);
    setLabel(v.label);
    setLabelBn(v.label_translations?.bn ?? "");
    setCode(v.value);
    setActive(v.is_active);
    setFormError(null);
    focusLabel();
  }

  function replaceValue(next: CatalogAttributeValue) {
    setData((d) =>
      d
        ? {
            ...d,
            values: d.values.map((v) =>
              v.id === next.id ? { ...next, products_count: v.products_count, variants_count: v.variants_count } : v,
            ),
          }
        : d,
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    const trimmed = label.trim();
    if (!trimmed) {
      setFormError("Value name is required.");
      focusLabel();
      return;
    }
    const clash = values.find((v) => v.id !== editingId && v.label.trim().toLowerCase() === trimmed.toLowerCase());
    if (clash) {
      setFormError(`“${clash.label}” already exists for ${data.attribute.name}.`);
      focusLabel();
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      if (editingId != null) {
        const res = await updateAttributeValue(data.attribute.id, editingId, {
          label: trimmed,
          label_translations: translationsPayload(labelBn),
          ...(code.trim() && code.trim() !== editing?.value ? { value: code.trim() } : {}),
          is_active: active,
        });
        replaceValue(res.data);
        pushToast({ title: `“${res.data.label}” saved`, tone: "success" });
        resetForm();
      } else {
        const res = await createAttributeValue(data.attribute.id, {
          label: trimmed,
          label_translations: translationsPayload(labelBn),
        });
        setData((d) => (d ? { ...d, values: [...d.values, { ...res.data, products_count: 0, variants_count: 0 }] } : d));
        pushToast({ title: `“${res.data.label}” added`, tone: "success" });
        setLabel("");
        setLabelBn("");
      }
      focusLabel();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(v: CatalogAttributeValue) {
    if (!data) return;
    try {
      const res = await updateAttributeValue(data.attribute.id, v.id, { is_active: !v.is_active });
      replaceValue(res.data);
      if (editingId === v.id) setActive(res.data.is_active);
      pushToast({ title: `“${v.label}” ${res.data.is_active ? "enabled" : "disabled"}`, tone: "success" });
    } catch (err) {
      pushToast({ title: "Update failed", description: errorMessage(err), tone: "error" });
    }
  }

  async function move(index: number, delta: -1 | 1) {
    if (!data) return;
    const target = index + delta;
    if (target < 0 || target >= values.length) return;
    const previous = values;
    const next = [...values];
    [next[index], next[target]] = [next[target]!, next[index]!];
    setData({ ...data, values: next });
    try {
      await reorderAttributeValues(data.attribute.id, next.map((v) => v.id));
    } catch (err) {
      setData((d) => (d ? { ...d, values: previous } : d));
      pushToast({ title: "Reorder failed", description: errorMessage(err), tone: "error" });
    }
  }

  const attributeName = data?.attribute.name ?? "Attribute";
  const reorderable = !filter.trim() && values.length > 1;

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[
          { label: "Catalog", to: "/commerce/catalog/products" },
          { label: "Attributes", to: "/commerce/catalog/attributes" },
          { label: attributeName },
        ]}
        title={data ? `${attributeName} values` : "Attribute values"}
        description="Add the values merchants pick in the product editor. Renaming keeps the same value, so existing variants stay linked."
        actions={
          <Link
            to="/commerce/catalog/attributes"
            className="inline-flex items-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm font-semibold hover:text-[var(--color-primary)]"
          >
            ← All attributes
          </Link>
        }
      />

      {loading && !data ? <p className="surface-panel p-4 text-sm text-muted">Loading values…</p> : null}
      {loadError ? (
        <div role="alert" className="surface-panel flex items-center justify-between gap-3 p-4 text-sm text-[var(--color-danger)]">
          <span>Could not load values: {loadError}</span>
          <Button size="sm" variant="secondary" onClick={() => void load()}>
            Retry
          </Button>
        </div>
      ) : null}

      {data && !hasValueList(data.attribute) ? (
        <p className="surface-panel p-4 text-sm">
          <strong>{attributeName}</strong> is a {kindLabel(kindOf(data.attribute)).toLowerCase()} attribute, so values are typed per product in
          the product editor. Change its type to “List of values” on the{" "}
          <Link to="/commerce/catalog/attributes" className="font-semibold text-[var(--color-primary)]">
            Attributes page
          </Link>{" "}
          to manage a fixed list.
        </p>
      ) : null}

      {data && hasValueList(data.attribute) ? (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(280px,340px)]">
          <section className="surface-panel min-w-0 space-y-3 p-4" aria-labelledby="values-list-title">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 id="values-list-title" className="text-sm font-semibold">
                Values <span className="font-normal text-muted">({values.length})</span>
              </h2>
              {values.length > 6 ? (
                <SearchInput
                  label="Filter values"
                  name="value-filter"
                  className="max-w-xs"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Type to filter"
                />
              ) : null}
            </div>

            {values.length === 0 ? (
              <p className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] p-6 text-center text-sm text-muted">
                No values yet. Add the first one with the “Add new value” form.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[440px] text-sm" data-testid="attribute-values-table">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] text-left text-xs uppercase tracking-wide text-muted">
                      <th scope="col" className="w-[72px] py-2 pr-2 font-semibold">
                        Order
                      </th>
                      <th scope="col" className="py-2 pr-2 font-semibold">
                        Value · বাংলা
                      </th>
                      <th scope="col" className="py-2 pr-2 font-semibold">
                        Status · usage
                      </th>
                      <th scope="col" className="py-2 text-right font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((v) => {
                      const index = values.findIndex((x) => x.id === v.id);
                      const used = usageCount(v) > 0;
                      return (
                        <tr
                          key={v.id}
                          className={`border-b border-[var(--color-border)] last:border-0 ${editingId === v.id ? "bg-[var(--color-primary)]/5" : ""}`}
                        >
                          <td className="py-2 pr-2">
                            <div className="flex gap-1">
                              <button
                                type="button"
                                aria-label={`Move ${v.label} up`}
                                disabled={!reorderable || index === 0}
                                className="rounded border border-[var(--color-border)] px-1.5 text-xs disabled:opacity-30"
                                onClick={() => void move(index, -1)}
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                aria-label={`Move ${v.label} down`}
                                disabled={!reorderable || index === values.length - 1}
                                className="rounded border border-[var(--color-border)] px-1.5 text-xs disabled:opacity-30"
                                onClick={() => void move(index, 1)}
                              >
                                ↓
                              </button>
                            </div>
                          </td>
                          <td className="py-2 pr-2">
                            <span className={`font-medium ${v.is_active ? "" : "text-muted line-through"}`}>{v.label}</span>
                            <span className="ml-1.5 font-mono text-[11px] text-muted">{v.value}</span>
                            {v.label_translations?.bn ? (
                              <span className="block text-xs text-muted" lang="bn">
                                {v.label_translations.bn}
                              </span>
                            ) : null}
                          </td>
                          <td className="py-2 pr-2">
                            <StatusBadge status={v.is_active ? "active" : "inactive"} />
                            <span className="mt-0.5 block text-xs text-muted">{usageText(v)}</span>
                          </td>
                          <td className="py-2 text-right">
                            <div className="flex justify-end gap-1.5">
                              <Button size="sm" variant="secondary" aria-label={`Edit ${v.label}`} onClick={() => startEdit(v)}>
                                Edit
                              </Button>
                              <Button size="sm" variant="ghost" aria-label={`${v.is_active ? "Disable" : "Enable"} ${v.label}`} onClick={() => void toggleActive(v)}>
                                {v.is_active ? "Disable" : "Enable"}
                              </Button>
                              {!used ? (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-[var(--color-danger)]"
                                  aria-label={`Delete ${v.label}`}
                                  onClick={() => setPendingDelete(v)}
                                >
                                  Delete
                                </Button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {shown.length === 0 ? <p className="py-4 text-center text-sm text-muted">No values match “{filter}”.</p> : null}
              </div>
            )}
            <p className="text-xs text-muted">
              Values used by products or variants can't be deleted — disable them to hide them from new products while existing variants keep working.
            </p>
          </section>

          <aside className="surface-panel space-y-3 p-4 xl:sticky xl:top-4" aria-labelledby="value-form-title">
            <h2 id="value-form-title" className="text-sm font-semibold">
              {editing ? `Edit value · ${editing.label}` : `Add new value to ${attributeName}`}
            </h2>
            <form className="space-y-3" onSubmit={(e) => void submit(e)} noValidate>
              {formError ? (
                <p role="alert" className="rounded-[var(--radius-md)] bg-red-50 px-3 py-2 text-xs text-red-700">
                  {formError}
                </p>
              ) : null}
              <Input
                id={LABEL_INPUT_ID}
                label="Value name (English) *"
                placeholder="e.g. Cotton"
                autoComplete="off"
                maxLength={255}
                value={label}
                aria-invalid={Boolean(formError)}
                onChange={(e) => {
                  setLabel(e.target.value);
                  if (formError) setFormError(null);
                }}
              />
              <Input
                label="Value name (বাংলা)"
                lang="bn"
                placeholder="ঐচ্ছিক — যেমন সুতি"
                autoComplete="off"
                maxLength={255}
                value={labelBn}
                hint="Optional. Shoppers see the English name when this is empty."
                onChange={(e) => setLabelBn(e.target.value)}
              />
              {editing ? (
                <>
                  <Input
                    label="Value code"
                    value={code}
                    maxLength={120}
                    hint="Internal identifier. Changing it keeps the same value ID and variant links."
                    onChange={(e) => setCode(e.target.value)}
                  />
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
                    Active (selectable for new products)
                  </label>
                  {usageCount(editing) > 0 ? (
                    <p className="text-xs text-muted">Used by {usageText(editing)} — changes appear on those products immediately.</p>
                  ) : null}
                </>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={busy}>
                  {busy ? "Saving…" : editing ? "Save changes" : "Add value"}
                </Button>
                {editing ? (
                  <Button variant="ghost" disabled={busy} onClick={resetForm}>
                    Cancel
                  </Button>
                ) : null}
              </div>
              {!editing ? <p className="text-xs text-muted">Press Enter to add; the field clears so you can type the next value.</p> : null}
            </form>
          </aside>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete value?"
        message={`Delete “${pendingDelete?.label ?? ""}”? It isn't used by any product.`}
        danger
        confirmLabel="Delete"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          const target = pendingDelete;
          if (!target || !data) return;
          void deleteAttributeValue(data.attribute.id, target.id)
            .then(() => {
              setPendingDelete(null);
              if (editingId === target.id) resetForm();
              setData((d) => (d ? { ...d, values: d.values.filter((v) => v.id !== target.id) } : d));
              pushToast({ title: `“${target.label}” deleted`, tone: "success" });
            })
            .catch((err) => {
              setPendingDelete(null);
              pushToast({ title: "Delete failed", description: errorMessage(err), tone: "error" });
            });
        }}
      />
    </div>
  );
}
