import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { AdminImageField } from "@/components/media/AdminImageField";
import type { CmsArticle } from "@/services/cms";

export type ArticleFormPayload = {
  title: string;
  slug?: string;
  type: string;
  locale: string;
  excerpt: string | null;
  body: string | null;
  hero_image_path: string | null;
  seo_title: string | null;
  seo_description: string | null;
  seo_keywords: string | null;
  canonical_url: string | null;
  og_image_path: string | null;
  noindex: boolean;
};

export function ArticleForm({
  mode,
  initial,
  busy = false,
  onSubmit,
  onCancel,
}: {
  mode: "create" | "edit";
  initial?: CmsArticle | null;
  busy?: boolean;
  onSubmit: (payload: ArticleFormPayload) => Promise<void> | void;
  onCancel?: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [type, setType] = useState(initial?.type ?? "blog");
  const [locale, setLocale] = useState(initial?.locale ?? "en");
  const [heroImagePath, setHeroImagePath] = useState(initial?.hero_image_path ?? "");
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [seoTitle, setSeoTitle] = useState(initial?.seo_title ?? "");
  const [seoDescription, setSeoDescription] = useState(initial?.seo_description ?? "");
  const [seoKeywords, setSeoKeywords] = useState(initial?.seo_keywords ?? "");
  const [canonicalUrl, setCanonicalUrl] = useState(initial?.canonical_url ?? "");
  const [ogImagePath, setOgImagePath] = useState(initial?.og_image_path ?? "");
  const [noindex, setNoindex] = useState(Boolean(initial?.noindex));
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Article title is required.");
      return;
    }
    setError(null);
    await onSubmit({
      title: title.trim(),
      slug: slug.trim() || undefined,
      type,
      locale,
      excerpt: excerpt.trim() || null,
      body: body.trim() || null,
      hero_image_path: heroImagePath.trim() || null,
      seo_title: seoTitle.trim() || null,
      seo_description: seoDescription.trim() || null,
      seo_keywords: seoKeywords.trim() || null,
      canonical_url: canonicalUrl.trim() || null,
      og_image_path: ogImagePath.trim() || null,
      noindex,
    });
  }

  return (
    <form className="space-y-3" onSubmit={(e) => void handleSubmit(e)}>
      {error ? (
        <p role="alert" className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}
      <div className="grid gap-3 md:grid-cols-2">
        <Input label="Title *" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Input
          label="Slug"
          hint={mode === "create" ? "Auto-derived from title if blank" : undefined}
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
        />
        <Select label="Type" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="blog">Blog</option>
          <option value="buying_guide">Buying guide</option>
          <option value="editorial">Editorial</option>
        </Select>
        <Select label="Locale" value={locale} onChange={(e) => setLocale(e.target.value)}>
          <option value="en">English (en)</option>
          <option value="bn">Bangla (bn)</option>
        </Select>
        <div className="md:col-span-2">
          <AdminImageField label="Hero image" value={heroImagePath} onChange={(next) => setHeroImagePath(next ?? "")} />
        </div>
        <div className="md:col-span-2">
          <Input label="Excerpt" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
        </div>
        <label className="flex flex-col gap-1.5 text-sm md:col-span-2">
          <span className="font-medium">Body</span>
          <textarea
            className="min-h-32 rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2"
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </label>
        <Input label="SEO Title" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
        <Input
          label="SEO Description"
          value={seoDescription}
          onChange={(e) => setSeoDescription(e.target.value)}
        />
        <Input
          label="SEO Keywords"
          value={seoKeywords}
          onChange={(e) => setSeoKeywords(e.target.value)}
        />
        <Input
          label="Canonical URL"
          value={canonicalUrl}
          onChange={(e) => setCanonicalUrl(e.target.value)}
        />
        <div className="md:col-span-2">
          <AdminImageField
            label="OG image"
            value={ogImagePath}
            onChange={(next) => setOgImagePath(next ?? "")}
            hint="Shown when the article is shared on social media (1200×630 recommended)."
          />
        </div>
        <label className="flex items-end gap-2 pb-2 text-sm">
          <input type="checkbox" checked={noindex} onChange={(e) => setNoindex(e.target.checked)} />
          noindex
        </label>
      </div>

      <div className="flex flex-wrap gap-2 pt-2">
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={busy || !title.trim()}>
          {mode === "create" ? "Create draft" : "Save content"}
        </Button>
      </div>
    </form>
  );
}
