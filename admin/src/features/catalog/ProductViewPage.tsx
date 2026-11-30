import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { env } from "@/config/env";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { formatMinor } from "@/lib/money";
import { sanitizeRichText } from "@/lib/sanitize-html";
import { getProduct, variantPriceMinor, type CatalogProduct } from "@/services/catalog";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="surface-panel space-y-3 p-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{title}</h2>
      {children}
    </section>
  );
}

export function ProductViewPage() {
  const { productId } = useParams();
  const { pushToast } = useUi();
  const [product, setProduct] = useState<CatalogProduct | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!productId) return;
    let active = true;
    void Promise.resolve()
      .then(async () => {
        if (!active) return;
        setLoading(true);
        const res = await getProduct(productId);
        if (active) setProduct(res.data);
      })
      .catch((err) => {
        if (active) pushToast({ title: "Load failed", description: errorMessage(err), tone: "error" });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId, pushToast]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  if (!product) {
    return <div className="surface-panel p-6 text-sm text-muted">Product not found.</div>;
  }

  const preview = `${env.storefrontUrl}/products/${product.slug}`;

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[
          { label: "Products", to: "/commerce/catalog/products" },
          { label: product.name },
        ]}
        title={product.name}
        description="Read-only admin product detail — the same data the single-page editor edits."
        actions={
          <>
            <StatusBadge status={product.status} />
            <a href={preview} target="_blank" rel="noreferrer">
              <Button variant="secondary">Preview storefront</Button>
            </a>
            <Link to={`/commerce/catalog/products/${product.id}`}>
              <Button>Edit</Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Basic information">
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt className="text-muted">ID</dt>
            <dd>#{product.id}</dd>
            <dt className="text-muted">Slug</dt>
            <dd>{product.slug}</dd>
            <dt className="text-muted">Type</dt>
            <dd>{product.product_type ?? "simple"}</dd>
            <dt className="text-muted">Visibility</dt>
            <dd>{product.visibility ?? "catalog"}</dd>
            <dt className="text-muted">Search visible</dt>
            <dd>{product.search_visibility !== false ? "Yes" : "No"}</dd>
            <dt className="text-muted">Brand</dt>
            <dd>{product.brand?.name ?? "—"}</dd>
            <dt className="text-muted">Primary category</dt>
            <dd>{product.category?.name ?? "—"}</dd>
            <dt className="text-muted">Additional categories</dt>
            <dd>
              {(product.additional_categories ?? []).length
                ? product.additional_categories!.map((c) => c.name).join(", ")
                : "—"}
            </dd>
            <dt className="text-muted">Featured</dt>
            <dd>{product.is_featured ? "Yes" : "No"}</dd>
          </dl>
          <p className="text-sm">{product.summary || "No summary"}</p>
          {product.description ? (
            <div
              className="rich-text-content text-xs text-muted"
              dangerouslySetInnerHTML={{ __html: sanitizeRichText(product.description) }}
            />
          ) : null}
          {product.tags?.length ? (
            <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
              {product.tags.map((tag) => (
                <li key={tag} className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface-low)] px-2 py-0.5 text-xs">
                  {tag}
                </li>
              ))}
            </ul>
          ) : null}
        </Section>

        <Section title="Pricing">
          <p className="text-lg font-semibold">
            {formatMinor(product.default_price_amount_minor, product.currency_code ?? "BDT")}
          </p>
          <p className="text-sm text-muted">Tax class: {product.tax_class || "—"}</p>
          <ul className="space-y-1 text-sm">
            {(product.variants ?? []).map((v) => (
              <li key={v.id}>
                {v.sku}: {formatMinor(variantPriceMinor(v), v.currency_code ?? "BDT")}
                {v.compare_at_amount_minor != null
                  ? ` (compare-at ${formatMinor(v.compare_at_amount_minor, v.currency_code ?? "BDT")})`
                  : ""}
                {v.cost_amount_minor != null
                  ? ` · cost ${formatMinor(v.cost_amount_minor, v.currency_code ?? "BDT")}`
                  : ""}
                {v.profit_margin_percent != null ? ` · margin ${v.profit_margin_percent}%` : ""}
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Variants & attributes">
          <ul className="space-y-2 text-sm">
            {(product.variants ?? []).map((v) => (
              <li key={v.id} className="flex justify-between gap-2 border-b border-[var(--color-border)] pb-2">
                <span>
                  {v.name} · {v.sku}
                  {v.barcode ? ` · ${v.barcode}` : ""}
                  {v.is_default ? " · default" : ""}
                </span>
                <StatusBadge status={v.status} />
              </li>
            ))}
          </ul>
          {(product.attribute_values ?? []).length > 0 ? (
            <ul className="space-y-1 text-xs text-muted">
              {product.attribute_values!.map((av, idx) => (
                <li key={av.id ?? idx}>
                  {av.attribute?.name ?? `Attr #${av.attribute_id}`}:{" "}
                  {av.option?.label ?? av.value_text ?? "—"}
                </li>
              ))}
            </ul>
          ) : null}
        </Section>

        <Section title="Inventory">
          <p className="text-xs text-muted">
            Low-stock threshold: {product.low_stock_threshold ?? "Default"}
          </p>
          {(product.inventory_balances ?? []).length === 0 ? (
            <p className="text-sm text-muted">No balances.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {(product.inventory_balances ?? []).map((b) => (
                <li key={b.id}>
                  Variant {b.product_variant_id} @ {b.warehouse?.name ?? b.warehouse_id}: available{" "}
                  {b.available} (on hand {b.on_hand}, reserved {b.reserved})
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Media">
          <div className="flex flex-wrap gap-2">
            {(product.media ?? []).length === 0 ? (
              <p className="text-sm text-muted">No media uploaded.</p>
            ) : (
              (product.media ?? []).map((m) => (
                <img
                  key={m.id}
                  src={m.url || m.path}
                  alt={m.alt_text ?? ""}
                  className="h-20 w-20 rounded object-cover"
                />
              ))
            )}
          </div>
        </Section>

        <Section title="Specifications">
          {(product.specifications ?? []).length === 0 ? (
            <p className="text-sm text-muted">No specifications.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {(product.specifications ?? []).map((s, i) => (
                <li key={i}>
                  {s.group_name ? `${s.group_name}: ` : ""}
                  <strong>{s.label}</strong> — {s.value}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Shipping">
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt className="text-muted">Package weight</dt>
            <dd>{product.package_weight_grams ?? "—"} g</dd>
            <dt className="text-muted">Dimensions (mm)</dt>
            <dd>
              {product.length_mm ?? "—"} × {product.width_mm ?? "—"} × {product.height_mm ?? "—"}
            </dd>
            <dt className="text-muted">Shipping class</dt>
            <dd>{product.shipping_class || "—"}</dd>
            <dt className="text-muted">Fragile</dt>
            <dd>{product.is_fragile ? "Yes" : "No"}</dd>
            <dt className="text-muted">Warranty</dt>
            <dd>
              {product.warranty_months != null ? `${product.warranty_months} mo` : "—"}{" "}
              {product.warranty_text || ""}
            </dd>
          </dl>
        </Section>

        <Section title="SEO">
          <p className="text-sm font-medium">{product.seo_title || product.name}</p>
          <p className="text-sm text-muted">{product.seo_description || "—"}</p>
          <p className="text-xs text-muted">Keywords: {product.seo_keywords || "—"}</p>
          <p className="text-xs text-muted">Canonical: {product.canonical_url || preview}</p>
          <p className="text-xs text-muted">OG image: {product.og_image_path || "—"}</p>
        </Section>

        <Section title="Merchandising & AI">
          <p className="text-xs text-muted">
            AI recommendation eligible: {product.ai_recommendation_eligible !== false ? "Yes" : "No"} ·
            AI review status: {product.ai_content_status ?? "none"}
          </p>
          {(product.relations ?? []).length === 0 ? (
            <p className="text-sm text-muted">No product relations.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {(product.relations ?? []).map((r) => (
                <li key={`${r.relation_type}-${r.related_product_id}`}>
                  {r.relation_type}: {r.related_product?.name ?? r.related_product_id}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Audit / timestamps">
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt className="text-muted">Created</dt>
            <dd>{product.created_at ? new Date(product.created_at).toLocaleString() : "—"}</dd>
            <dt className="text-muted">Updated</dt>
            <dd>{product.updated_at ? new Date(product.updated_at).toLocaleString() : "—"}</dd>
            <dt className="text-muted">Published</dt>
            <dd>{product.published_at ? new Date(product.published_at).toLocaleString() : "—"}</dd>
          </dl>
        </Section>
      </div>
    </div>
  );
}
