import { useMemo, useState } from "react";
import type { CatalogCategory } from "@/services/catalog";

type Node = { cat: CatalogCategory; depth: number; path: string };

function flattenTree(categories: CatalogCategory[]): Node[] {
  const byParent = new Map<number | null, CatalogCategory[]>();
  for (const c of categories) {
    const key = c.parent_id ?? null;
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key)!.push(c);
  }
  const ids = new Set(categories.map((c) => c.id));
  const out: Node[] = [];
  const visit = (parent: number | null, depth: number, prefix: string) => {
    for (const c of byParent.get(parent) ?? []) {
      const path = prefix ? `${prefix} › ${c.name}` : c.name;
      out.push({ cat: c, depth, path });
      if (depth < 8) visit(c.id, depth + 1, path);
    }
  };
  visit(null, 0, "");
  // Orphans whose parent is missing from the light list.
  for (const c of categories) {
    if (c.parent_id != null && !ids.has(c.parent_id) && !out.some((n) => n.cat.id === c.id)) {
      out.push({ cat: c, depth: 0, path: c.name });
    }
  }
  return out;
}

/**
 * Searchable nested multi-category selector. One selected category is primary
 * (`category_id`); the rest are additional categories.
 */
export function CategorySelector({
  categories,
  primaryId,
  additionalIds,
  onChange,
  error,
}: {
  categories: CatalogCategory[];
  primaryId: string;
  additionalIds: string[];
  onChange: (next: { primaryId: string; additionalIds: string[] }) => void;
  error?: string;
}) {
  const [q, setQ] = useState("");
  const nodes = useMemo(() => flattenTree(categories), [categories]);
  const selected = useMemo(() => {
    const ids = [primaryId, ...additionalIds.filter((id) => id !== primaryId)].filter(Boolean);
    return ids.map((id) => nodes.find((n) => String(n.cat.id) === id)).filter((n): n is Node => Boolean(n));
  }, [additionalIds, nodes, primaryId]);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return nodes;
    return nodes.filter((n) => n.path.toLowerCase().includes(term));
  }, [nodes, q]);

  function toggle(id: string) {
    const isSelected = id === primaryId || additionalIds.includes(id);
    if (isSelected) {
      if (id === primaryId) {
        const [nextPrimary = "", ...rest] = additionalIds.filter((x) => x !== id);
        onChange({ primaryId: nextPrimary, additionalIds: rest });
      } else {
        onChange({ primaryId, additionalIds: additionalIds.filter((x) => x !== id) });
      }
      return;
    }
    if (!primaryId) onChange({ primaryId: id, additionalIds });
    else onChange({ primaryId, additionalIds: [...additionalIds, id] });
  }

  function makePrimary(id: string) {
    const rest = [primaryId, ...additionalIds].filter((x) => x && x !== id);
    onChange({ primaryId: id, additionalIds: Array.from(new Set(rest)) });
  }

  return (
    <div className="space-y-2" data-testid="category-selector">
      {selected.length ? (
        <ul className="flex flex-wrap gap-1.5" aria-label="Selected categories">
          {selected.map((n) => {
            const id = String(n.cat.id);
            const isPrimary = id === primaryId;
            return (
              <li
                key={id}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                  isPrimary ? "bg-[var(--color-primary)] text-white" : "bg-[var(--color-surface-low)]"
                }`}
                title={n.path}
              >
                {isPrimary ? <span aria-label="Primary category">★</span> : null}
                {n.cat.name}
                {!isPrimary ? (
                  <button type="button" className="underline-offset-2 hover:underline" onClick={() => makePrimary(id)}>
                    make primary
                  </button>
                ) : null}
                <button type="button" aria-label={`Remove ${n.cat.name}`} onClick={() => toggle(id)}>
                  ×
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-xs text-muted">No category selected. The first category you choose becomes primary.</p>
      )}
      <input
        aria-label="Search categories"
        className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3 py-1.5 text-sm"
        placeholder="Search categories…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <ul className="max-h-56 overflow-y-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white py-1" role="listbox" aria-multiselectable="true" aria-label="Categories">
        {visible.length === 0 ? (
          <li className="px-3 py-2 text-xs text-muted">No categories match “{q}”.</li>
        ) : (
          visible.map((n) => {
            const id = String(n.cat.id);
            const checked = id === primaryId || additionalIds.includes(id);
            return (
              <li key={id} role="option" aria-selected={checked}>
                <label
                  className="flex cursor-pointer items-center gap-2 px-3 py-1 text-sm hover:bg-[var(--color-surface-low)]"
                  style={{ paddingLeft: q ? 12 : 12 + n.depth * 16 }}
                  title={n.path}
                >
                  <input type="checkbox" checked={checked} onChange={() => toggle(id)} />
                  <span className={n.cat.is_active === false ? "text-muted line-through" : ""}>{q ? n.path : n.cat.name}</span>
                  {id === primaryId ? <span className="ml-auto text-[10px] font-semibold text-[var(--color-primary)]">PRIMARY</span> : null}
                </label>
              </li>
            );
          })
        )}
      </ul>
      {error ? <p role="alert" className="text-xs font-medium text-[var(--color-danger)]">{error}</p> : null}
    </div>
  );
}
