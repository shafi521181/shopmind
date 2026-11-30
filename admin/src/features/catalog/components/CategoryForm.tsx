import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { AdminImageField } from "@/components/media/AdminImageField";
import { Select } from "@/components/ui/Select";
import type { CatalogAttribute, CatalogCategory } from "@/services/catalog";

export type CategoryFormPayload = {
  name: string;
  slug?: string;
  parent_id: number | null;
  description: string | null;
  image_path: string | null;
  seo_title: string | null;
  seo_description: string | null;
  seo_keywords: string | null;
  sort_order: number;
  is_active: boolean;
  show_on_homepage: boolean;
  attribute_ids: number[];
};

export function CategoryForm({
  mode,
  initial,
  allCategories,
  attributes,
  busy = false,
  onSubmit,
  onCancel,
}: {
  mode: "create" | "edit";
  initial?: CatalogCategory | null;
  allCategories: CatalogCategory[];
  attributes: CatalogAttribute[];
  busy?: boolean;
  onSubmit: (payload: CategoryFormPayload) => Promise<void> | void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [parentId, setParentId] = useState(initial?.parent_id ? String(initial.parent_id) : "");
  const [sortOrder, setSortOrder] = useState(String(initial?.sort_order ?? 0));
  const [imagePath, setImagePath] = useState(initial?.image_path ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [seoTitle, setSeoTitle] = useState(initial?.seo_title ?? "");
  const [seoDescription, setSeoDescription] = useState(initial?.seo_description ?? "");
  const [seoKeywords, setSeoKeywords] = useState(initial?.seo_keywords ?? "");
  const [isActive, setIsActive] = useState(initial?.is_active !== false);
  const [showOnHomepage, setShowOnHomepage] = useState(Boolean(initial?.show_on_homepage));
  const [selectedAttrIds, setSelectedAttrIds] = useState<number[]>(
    (initial?.attributes ?? []).map((a) => a.id),
  );
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Category name is required.");
      return;
    }
    setError(null);
    await onSubmit({
      name: name.trim(),
      slug: slug.trim() || undefined,
      parent_id: parentId ? Number(parentId) : null,
      description: description.trim() || null,
      image_path: imagePath.trim() || null,
      seo_title: seoTitle.trim() || null,
      seo_description: seoDescription.trim() || null,
      seo_keywords: seoKeywords.trim() || null,
      sort_order: Math.max(0, Number(sortOrder || 0)),
      is_active: isActive,
      show_on_homepage: showOnHomepage,
      attribute_ids: selectedAttrIds,
    });
  }

  return (
    <form className="space-y-3" onSubmit={(e) => void handleSubmit(e)}>
      {error ? (
        <p role="alert" className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}
      <Input label="Name *" value={name} onChange={(e) => setName(e.target.value)} />
      <Input
        label="Slug"
        hint={mode === "create" ? "Auto-generated if blank" : undefined}
        value={slug}
        onChange={(e) => setSlug(e.target.value)}
      />
      <Select label="Parent category" value={parentId} onChange={(e) => setParentId(e.target.value)}>
        <option value="">Root</option>
        {allCategories
          .filter((c) => !initial || c.id !== initial.id)
          .map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
      </Select>
      <Input
        label="Sort order"
        type="number"
        min="0"
        value={sortOrder}
        onChange={(e) => setSortOrder(e.target.value)}
      />
      <AdminImageField label="Category image" value={imagePath} onChange={(next) => setImagePath(next ?? "")} />
      <label className="block text-sm">
        <span className="mb-1 block text-xs font-semibold text-muted">Description</span>
        <textarea
          className="min-h-20 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-sm"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      <Input label="SEO title" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
      <Input label="SEO description" value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} />
      <Input label="SEO keywords" value={seoKeywords} onChange={(e) => setSeoKeywords(e.target.value)} />
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          Active
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={showOnHomepage}
            onChange={(e) => setShowOnHomepage(e.target.checked)}
          />
          Show on homepage
        </label>
      </div>
      {attributes.length > 0 ? (
        <div className="space-y-1 border-t border-[var(--color-border)] pt-3">
          <p className="text-xs font-semibold uppercase text-muted">Category attributes</p>
          <div className="flex flex-wrap gap-2">
            {attributes.map((a) => {
              const checked = selectedAttrIds.includes(a.id);
              return (
                <label key={a.id} className="flex items-center gap-1 rounded border px-2 py-1 text-xs">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setSelectedAttrIds(
                        checked
                          ? selectedAttrIds.filter((x) => x !== a.id)
                          : [...selectedAttrIds, a.id],
                      )
                    }
                  />
                  {a.name}
                </label>
              );
            })}
          </div>
        </div>
      ) : null}
      <div className="flex gap-2 pt-2">
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={busy || !name.trim()}>
          {mode === "create" ? "Create category" : "Save category"}
        </Button>
      </div>
    </form>
  );
}
