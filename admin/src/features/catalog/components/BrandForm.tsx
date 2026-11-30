import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { AdminImageField } from "@/components/media/AdminImageField";
import type { CatalogBrand } from "@/services/catalog";

export type BrandFormPayload = {
  name: string;
  slug?: string;
  description: string | null;
  logo_path: string | null;
  website_url: string | null;
  seo_title: string | null;
  seo_description: string | null;
  seo_keywords: string | null;
  is_active: boolean;
};

export function BrandForm({
  mode,
  initial,
  busy = false,
  onSubmit,
  onCancel,
}: {
  mode: "create" | "edit";
  initial?: CatalogBrand | null;
  busy?: boolean;
  onSubmit: (payload: BrandFormPayload) => Promise<void> | void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [logoPath, setLogoPath] = useState(initial?.logo_path ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(initial?.website_url ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [seoTitle, setSeoTitle] = useState(initial?.seo_title ?? "");
  const [seoDescription, setSeoDescription] = useState(initial?.seo_description ?? "");
  const [seoKeywords, setSeoKeywords] = useState(initial?.seo_keywords ?? "");
  const [isActive, setIsActive] = useState(initial?.is_active !== false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Brand name is required.");
      return;
    }
    setError(null);
    await onSubmit({
      name: name.trim(),
      slug: slug.trim() || undefined,
      description: description.trim() || null,
      logo_path: logoPath.trim() || null,
      website_url: websiteUrl.trim() || null,
      seo_title: seoTitle.trim() || null,
      seo_description: seoDescription.trim() || null,
      seo_keywords: seoKeywords.trim() || null,
      is_active: isActive,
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
      <AdminImageField label="Brand logo" value={logoPath} onChange={(next) => setLogoPath(next ?? "")} aspect="square" />
      <Input
        label="Website URL"
        value={websiteUrl}
        onChange={(e) => setWebsiteUrl(e.target.value)}
        placeholder="https://..."
      />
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
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
        Visible / Active
      </label>
      <div className="flex gap-2 pt-2">
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={busy || !name.trim()}>
          {mode === "create" ? "Create brand" : "Save brand"}
        </Button>
      </div>
    </form>
  );
}
