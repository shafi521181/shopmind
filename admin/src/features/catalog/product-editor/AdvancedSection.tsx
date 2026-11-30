import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { unwrapList } from "@/lib/api-list";
import { listProducts, type CatalogProduct } from "@/services/catalog";
import type { ProductFormState } from "@/features/catalog/product-editor/model";

export type SpecRow = { label: string; value: string; group_name: string };
export type RelationRow = { related_product_id: number; relation_type: string; sort_order?: number };

const RELATION_TYPES = [
  ["related", "Related products"],
  ["upsell", "Upsells"],
  ["cross_sell", "Cross-sells"],
] as const;

export function AdvancedSection({
  specs,
  onSpecsChange,
  relations,
  onRelationsChange,
  knownNames = {},
  productId,
  form,
  patchForm,
  isCreate,
  busy,
  aiNote,
  aiDraft,
  onAi,
  onSaveDraftForAi,
}: {
  specs: SpecRow[];
  onSpecsChange: (next: SpecRow[]) => void;
  relations: RelationRow[];
  onRelationsChange: (next: RelationRow[]) => void;
  knownNames?: Record<number, string>;
  productId: number | null;
  form: ProductFormState;
  patchForm: <K extends keyof ProductFormState>(key: K, value: ProductFormState[K]) => void;
  isCreate: boolean;
  busy: boolean;
  aiNote: string | null;
  aiDraft?: string | null;
  onAi: (kind: "description" | "seo") => void;
  onSaveDraftForAi: () => void;
}) {
  const [productQuery, setProductQuery] = useState("");
  const debouncedQuery = useDebouncedValue(productQuery, 300);
  const [matches, setMatches] = useState<CatalogProduct[]>([]);

  useEffect(() => {
    const term = debouncedQuery.trim();
    if (term.length < 2) return;
    const controller = new AbortController();
    void listProducts({ q: term, per_page: "15" }, { signal: controller.signal })
      .then((res) => setMatches(unwrapList<CatalogProduct>(res.data)))
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setMatches([]);
      });
    return () => controller.abort();
  }, [debouncedQuery]);

  const visibleMatches = debouncedQuery.trim().length < 2 ? [] : matches;
  const nameFor = (id: number) =>
    knownNames[id] ?? visibleMatches.find((p) => p.id === id)?.name ?? `#${id}`;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Specifications</h3>
          <Button size="sm" variant="secondary" onClick={() => onSpecsChange([...specs, { label: "", value: "", group_name: "" }])}>
            + Add specification
          </Button>
        </div>
        <p className="text-xs text-muted">Shown in the storefront specifications table. Only enter verified facts.</p>
        {specs.length === 0 ? (
          <p className="text-xs text-muted">No specifications yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-xs">
              <thead className="text-left text-[11px] uppercase text-muted">
                <tr>
                  <th className="px-1 py-1">Group</th>
                  <th className="px-1 py-1">Label</th>
                  <th className="px-1 py-1">Value</th>
                  <th className="w-16" />
                </tr>
              </thead>
              <tbody>
                {specs.map((s, i) => (
                  <tr key={i}>
                    {(["group_name", "label", "value"] as const).map((k) => (
                      <td key={k} className="px-1 py-1">
                        <input
                          aria-label={`Specification ${k.replace("_name", "")} ${i + 1}`}
                          className="w-full rounded border border-[var(--color-border)] px-2 py-1"
                          value={s[k]}
                          onChange={(e) => onSpecsChange(specs.map((x, idx) => (idx === i ? { ...x, [k]: e.target.value } : x)))}
                        />
                      </td>
                    ))}
                    <td className="px-1 py-1 text-right">
                      <Button size="sm" variant="ghost" onClick={() => onSpecsChange(specs.filter((_, idx) => idx !== i))}>
                        Remove
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Linked products</h3>
        <label className="block text-xs text-muted">
          Search products
          <input
            value={productQuery}
            onChange={(e) => setProductQuery(e.target.value)}
            placeholder="Type at least 2 characters"
            className="mt-1 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-transparent px-2 py-1 text-sm text-[var(--color-text)]"
          />
        </label>
        <div className="grid gap-3 md:grid-cols-3">
          {RELATION_TYPES.map(([type, label]) => (
            <div key={type} className="space-y-2 rounded-[var(--radius-md)] border border-[var(--color-border)] p-2">
              <Select
                label={label}
                value=""
                onChange={(e) => {
                  const id = Number(e.target.value);
                  if (!id || id === productId) return;
                  if (relations.some((r) => r.related_product_id === id && r.relation_type === type)) return;
                  onRelationsChange([...relations, { related_product_id: id, relation_type: type, sort_order: relations.length }]);
                }}
              >
                <option value="">{visibleMatches.length ? "Add product…" : "Search to add a product"}</option>
                {visibleMatches
                  .filter((p) => p.id !== productId)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </Select>
              <ul className="space-y-1 text-xs">
                {relations
                  .filter((r) => r.relation_type === type)
                  .map((r) => (
                    <li key={`${type}-${r.related_product_id}`} className="flex items-center justify-between gap-2">
                      <span className="truncate">
                        {nameFor(r.related_product_id)}
                      </span>
                      <button
                        type="button"
                        className="text-[var(--color-danger)] hover:underline"
                        onClick={() =>
                          onRelationsChange(
                            relations.filter((x) => !(x.related_product_id === r.related_product_id && x.relation_type === type)),
                          )
                        }
                      >
                        Remove
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold">AI assist</h3>
        <p className="text-xs text-muted">
          AI drafts always need human review before publishing. Live AI is used only when credentials are configured.
        </p>
        {isCreate ? (
          <Button size="sm" variant="secondary" disabled={busy} onClick={onSaveDraftForAi}>
            Save draft &amp; run AI assist
          </Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => onAi("description")}>
              Suggest description
            </Button>
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => onAi("seo")}>
              Suggest SEO
            </Button>
          </div>
        )}
        {aiNote ? <p className="text-xs text-[var(--color-primary)]">{aiNote}</p> : null}
        <div className="grid gap-3 md:grid-cols-2">
          <Select label="AI content review status" value={form.ai_content_status} onChange={(e) => patchForm("ai_content_status", e.target.value)}>
            <option value="none">None</option>
            <option value="draft">Draft</option>
            <option value="pending_review">Pending review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </Select>
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <input
              type="checkbox"
              checked={form.ai_recommendation_eligible}
              onChange={(e) => patchForm("ai_recommendation_eligible", e.target.checked)}
            />
            Eligible for AI recommendations
          </label>
        </div>
        {aiDraft ? (
          <div>
            <p className="text-xs font-semibold text-muted">Stored AI description draft</p>
            <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap rounded bg-[var(--color-canvas)] p-3 text-xs">{aiDraft}</pre>
          </div>
        ) : null}
      </div>
    </div>
  );
}
