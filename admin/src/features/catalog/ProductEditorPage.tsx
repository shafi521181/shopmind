import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { RichTextEditor } from "@/components/forms/RichTextEditor";
import { TagInput } from "@/components/forms/TagInput";
import { AdminImageField } from "@/components/media/AdminImageField";
import type { GalleryItem } from "@/components/media/galleryModel";
import { useObjectUrlRegistry } from "@/components/media/mediaUtils";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { env } from "@/config/env";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { AdvancedSection, type RelationRow, type SpecRow } from "@/features/catalog/product-editor/AdvancedSection";
import { AttributeValuesEditor } from "@/features/catalog/product-editor/AttributeValuesEditor";
import { CategorySelector } from "@/features/catalog/product-editor/CategorySelector";
import { EditorCard } from "@/features/catalog/product-editor/EditorCard";
import {
  axesFromRows,
  buildProductFields,
  emptyForm,
  emptyVariantRow,
  normalizeDefault,
  productAttributePayload,
  productToForm,
  slugify,
  validateEditor,
  variantPayload,
  variantToRow,
  type EditorIssue,
  type EditorSectionId,
  type OptionValue,
  type ProductAttributeValue,
  type ProductFormState,
  type VariantAxis,
  type VariantRow,
} from "@/features/catalog/product-editor/model";
import { persistMedia, persistStock, sortMediaItems } from "@/features/catalog/product-editor/persistence";
import { PriceStockSection } from "@/features/catalog/product-editor/PriceStockSection";
import { ProductImagesSection, VariantImageModal } from "@/features/catalog/product-editor/ProductImagesSection";
import { VariantManager } from "@/features/catalog/product-editor/VariantManager";
import { PRODUCT_SECTIONS, legacyTabToSection } from "@/features/catalog/productSchema";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import {
  aiSuggestProduct,
  createProduct,
  createVariant,
  deleteVariant,
  duplicateProduct,
  getProduct,
  listAttributes,
  listBrands,
  listCategories,
  transitionProduct,
  updateProduct,
  updateVariant,
  type CatalogAttribute,
  type CatalogBrand,
  type CatalogCategory,
  type CatalogProduct,
} from "@/services/catalog";
import { listWarehouses, type Warehouse } from "@/services/inventory";

const TAX_CLASSES = [
  ["", "Not set"],
  ["standard", "Standard VAT"],
  ["reduced", "Reduced VAT"],
  ["zero_rated", "Zero-rated"],
  ["exempt", "VAT exempt"],
] as const;

type SaveReport = { tone: "error" | "warning" | "success"; title: string; lines: string[] } | null;

function scrollToSection(id: string) {
  const el = document.getElementById(`section-${id}`);
  if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function ProductEditorPage({ mode = "edit" }: { mode?: "create" | "edit" }) {
  const { productId: routeProductId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManageStock = hasPermission("inventory.manage");
  const registry = useObjectUrlRegistry();

  const routeId = mode === "create" || !routeProductId ? null : Number(routeProductId);
  /** Set when a create save persisted the draft but a follow-up step (media/stock) failed. */
  const [createdId, setCreatedId] = useState<number | null>(null);
  const persistedId = routeId ?? createdId;
  const isCreate = persistedId == null;

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [product, setProduct] = useState<CatalogProduct | null>(null);
  const [form, setForm] = useState<ProductFormState>(emptyForm);
  const [rows, setRows] = useState<VariantRow[]>(() => [emptyVariantRow({ is_default: true })]);
  const [axes, setAxes] = useState<VariantAxis[]>([]);
  const [attrValues, setAttrValues] = useState<ProductAttributeValue[]>([]);
  const [specs, setSpecs] = useState<SpecRow[]>([]);
  const [relations, setRelations] = useState<RelationRow[]>([]);
  const [mediaItems, setMediaItems] = useState<GalleryItem[]>([]);
  const [removedMediaIds, setRemovedMediaIds] = useState<number[]>([]);
  const originalVariantLinks = useRef(new Map<number, number | null>());
  const savedVariantPayloads = useRef(new Map<number, string>());
  const [warehouseId, setWarehouseId] = useState("");

  const [brands, setBrands] = useState<CatalogBrand[]>([]);
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [attributes, setAttributes] = useState<CatalogAttribute[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [knownProductNames, setKnownProductNames] = useState<Record<number, string>>({});

  const [issues, setIssues] = useState<EditorIssue[]>([]);
  const [report, setReport] = useState<SaveReport>(null);
  const [deleteRow, setDeleteRow] = useState<VariantRow | null>(null);
  const [variantImageKey, setVariantImageKey] = useState<string | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(null);

  const markDirty = useCallback(() => setDirty(true), []);

  const hydrate = useCallback((p: CatalogProduct) => {
    setProduct(p);
    setForm(productToForm(p));
    setSpecs((p.specifications ?? []).map((s) => ({ label: s.label, value: s.value, group_name: s.group_name ?? "" })));
    setRelations(
      (p.relations ?? []).map((r, i) => ({
        related_product_id: r.related_product_id,
        relation_type: r.relation_type,
        sort_order: r.sort_order ?? i,
      })),
    );
    setKnownProductNames(
      Object.fromEntries(
        (p.relations ?? [])
          .filter((r) => r.related_product?.name)
          .map((r) => [r.related_product_id, r.related_product!.name]),
      ),
    );
    const values = p.attribute_values ?? [];
    setAttrValues(
      values
        .filter((v) => v.product_variant_id == null)
        .map((v) => ({
          attribute_id: v.attribute_id,
          attribute_option_id: v.attribute_option_id ?? null,
          value_text: v.value_text ?? null,
        })),
    );
    const balances = p.inventory_balances ?? [];
    const hydratedRows = (p.variants ?? []).map((v) => {
      const options: OptionValue[] = values
        .filter((av) => av.product_variant_id === v.id)
        .map((av) => ({
          attribute_id: av.attribute_id,
          attribute_option_id: av.attribute_option_id ?? null,
          value_text: av.value_text ?? null,
        }));
      const available =
        v.stock_available ??
        balances.filter((b) => b.product_variant_id === v.id).reduce((n, b) => n + (b.available ?? 0), 0);
      return variantToRow(v, options, available);
    });
    const nextRows = hydratedRows.length ? normalizeDefault(hydratedRows) : [emptyVariantRow({ is_default: true })];
    setRows(nextRows);
    savedVariantPayloads.current = new Map(
      nextRows
        .filter((r) => r.id != null)
        .map((r) => [r.id as number, JSON.stringify(variantPayload(r, true))] as [number, string]),
    );
    setAxes(axesFromRows(nextRows));
    const items = sortMediaItems(p.media ?? []);
    originalVariantLinks.current = new Map(
      (p.media ?? []).map((m) => [m.id, m.product_variant_id ?? null] as [number, number | null]),
    );
    setMediaItems(items);
    setRemovedMediaIds([]);
    setDirty(false);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [b, c, a, productRes, warehouseRes] = await Promise.all([
        listBrands({ per_page: "100" }),
        listCategories({ light: "1" }),
        listAttributes({ per_page: "100" }),
        routeId != null ? getProduct(routeId) : Promise.resolve(null),
        canManageStock ? listWarehouses().catch(() => null) : Promise.resolve(null),
      ]);
      setBrands(unwrapList<CatalogBrand>(b.data));
      setCategories(unwrapList<CatalogCategory>(c.data));
      setAttributes(unwrapList<CatalogAttribute>(a.data));
      if (warehouseRes) {
        const list = unwrapList<Warehouse>(warehouseRes.data).filter((x) => !x.status || x.status === "active");
        setWarehouses(list);
        const def = list.find((x) => x.is_default) ?? (list.length === 1 ? list[0] : undefined);
        if (def) setWarehouseId(String(def.id));
      }
      if (productRes) {
        hydrate(productRes.data);
      }
      setIssues([]);
    } catch (err) {
      pushToast({ title: "Product editor failed to load", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [canManageStock, hydrate, pushToast, routeId]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const refreshAttributes = useCallback(async () => {
    try {
      const a = await listAttributes({ per_page: "100" });
      setAttributes(unwrapList<CatalogAttribute>(a.data));
      pushToast({ title: "Attribute list refreshed", tone: "success" });
    } catch (err) {
      pushToast({ title: "Could not refresh attributes", description: errorMessage(err), tone: "error" });
    }
  }, [pushToast]);

  const legacyTab = searchParams.get("tab");
  useEffect(() => {
    if (loading || !legacyTab) return;
    const target = legacyTabToSection(legacyTab, form.product_type);
    const t = window.setTimeout(() => scrollToSection(target), 50);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, legacyTab]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function patchForm<K extends keyof ProductFormState>(key: K, value: ProductFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    markDirty();
  }

  const variable = form.product_type === "variable";
  const defaultRow = rows.find((r) => r.is_default) ?? rows[0];

  function changeRows(next: VariantRow[]) {
    setRows(next);
    markDirty();
  }

  function patchDefaultRow(patch: Partial<VariantRow>) {
    if (!defaultRow) return;
    changeRows(rows.map((r) => (r.key === defaultRow.key ? { ...r, ...patch } : r)));
  }

  function changeMedia(next: GalleryItem[]) {
    setMediaItems(next);
    markDirty();
  }

  function onMediaRemoved(item: GalleryItem) {
    if (item.kind === "existing" && item.mediaId != null) {
      setRemovedMediaIds((ids) => (ids.includes(item.mediaId!) ? ids : [...ids, item.mediaId!]));
    } else if (item.kind === "file") {
      registry.revoke(item.previewUrl);
    }
  }

  function patchMediaItem(key: string, patch: Partial<GalleryItem>) {
    setMediaItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  }

  function setProductType(next: string) {
    if (next === form.product_type) return;
    if (next !== "variable" && rows.length > 1) {
      pushToast({
        title: "Keep one variant first",
        description: "Simple products have a single SKU. Remove or delete the extra variants before switching.",
        tone: "error",
      });
      return;
    }
    if (next !== "variable" && rows[0]?.options.length) {
      setRows(rows.map((r) => ({ ...r, options: [] })));
      setAxes([]);
    }
    patchForm("product_type", next);
  }

  const issuesBySection = useMemo(() => {
    const map = new Map<EditorSectionId, number>();
    for (const i of issues) map.set(i.section, (map.get(i.section) ?? 0) + 1);
    return map;
  }, [issues]);

  function runValidation(): EditorIssue[] {
    const found = validateEditor({ form, rows, isCreate, warehouseId, canManageStock });
    setIssues(found);
    if (found.length) {
      pushToast({ title: "Please fix the highlighted fields", description: found[0]!.message, tone: "error" });
      scrollToSection(found[0]!.section);
    }
    return found;
  }

  function productBody() {
    return {
      ...buildProductFields(form, isCreate),
      specifications: specs
        .filter((s) => s.label.trim() && s.value.trim())
        .map((s, i) => ({ label: s.label.trim(), value: s.value.trim(), group_name: s.group_name.trim() || null, sort_order: i })),
      attribute_values: productAttributePayload(attrValues),
      relations: relations
        .filter((r) => r.related_product_id !== persistedId)
        .map((r, i) => ({ related_product_id: r.related_product_id, relation_type: r.relation_type, sort_order: r.sort_order ?? i })),
    };
  }

  /** Media + stock + optional publish after the product row exists. Returns collected problems. */
  async function afterPersist(
    id: number,
    keyToId: Map<string, number>,
    rowsForStock: VariantRow[],
    publish: boolean,
  ): Promise<{ problems: string[]; pending: number; items: GalleryItem[] }> {
    const variantIdForKey = (key: string | null) => {
      if (!key) return null;
      if (keyToId.has(key)) return keyToId.get(key)!;
      const m = /^v-(\d+)$/.exec(key);
      return m ? Number(m[1]) : null;
    };
    const problems: string[] = [];
    const media = await persistMedia({
      productId: id,
      items: mediaItems,
      removedMediaIds,
      originalVariantLinks: originalVariantLinks.current,
      variantIdForKey,
      onItem: patchMediaItem,
    });
    problems.push(...media.errors);
    let pending = 0;
    if (canManageStock && warehouseId && rowsForStock.some((r) => r.stockQty.trim() && Number(r.stockQty) !== 0)) {
      const stock = await persistStock({
        productId: id,
        rows: rowsForStock,
        warehouseId: Number(warehouseId),
        variantIdForKey: (k) => variantIdForKey(k),
        batchKey: `${id}-${Date.now().toString(36)}`,
      });
      problems.push(...stock.errors);
      pending = stock.pending;
    }
    if (publish) {
      if (problems.length) {
        problems.push("Publishing was skipped because some steps failed.");
      } else {
        try {
          await transitionProduct(id, "published");
        } catch (err) {
          problems.push(`Saved as draft — publish blocked: ${errorMessage(err)}`);
        }
      }
    }
    return { problems, pending, items: media.items };
  }

  async function reloadAfterSave(id: number, keepFailed: { media: GalleryItem[]; rows: VariantRow[] }) {
    const fresh = await getProduct(id);
    hydrate(fresh.data);
    if (keepFailed.media.length) setMediaItems((prev) => [...prev, ...keepFailed.media]);
    if (keepFailed.rows.length) setRows((prev) => [...prev, ...keepFailed.rows]);
    if (keepFailed.media.length || keepFailed.rows.length) setDirty(true);
  }

  async function saveCreate(options: { publish?: boolean; thenSection?: string } = {}) {
    if (runValidation().length) return;
    setBusy(true);
    setReport(null);
    try {
      let created: CatalogProduct;
      try {
        const res = await createProduct({
          ...productBody(),
          currency_code: "BDT",
          variants: rows.map((r) => variantPayload(r, true)),
        });
        created = res.data;
      } catch (err) {
        setReport({ tone: "error", title: "Product was not created", lines: [errorMessage(err)] });
        pushToast({ title: "Create failed", description: errorMessage(err), tone: "error" });
        return;
      }

      const keyToId = new Map<string, number>();
      for (const r of rows) {
        const match = created.variants?.find((v) => v.sku.toUpperCase() === r.sku.trim().toUpperCase());
        if (match) keyToId.set(r.key, match.id);
      }
      setCreatedId(created.id);
      const { problems, pending, items } = await afterPersist(created.id, keyToId, rows, Boolean(options.publish));

      if (problems.length === 0) {
        setDirty(false);
        pushToast({
          title: options.publish ? "Product created and published" : "Product draft created",
          description: pending ? `${pending} stock adjustment(s) await approval.` : undefined,
          tone: "success",
        });
        const suffix = options.thenSection ? `?tab=${encodeURIComponent(options.thenSection)}` : "";
        navigate(`/commerce/catalog/products/${created.id}${suffix}`, { replace: true });
        return;
      }

      try {
        await reloadAfterSave(created.id, { media: items.filter((i) => i.kind !== "existing"), rows: [] });
      } catch (err) {
        problems.push(`Could not reload the saved draft: ${errorMessage(err)}`);
      }
      setReport({
        tone: "warning",
        title: `Draft saved as product #${created.id}, but some steps need attention`,
        lines: problems,
      });
      pushToast({ title: "Draft saved with problems", description: problems[0], tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit(options: { publish?: boolean; asDraft?: boolean } = {}): Promise<boolean> {
    if (persistedId == null) return false;
    if (runValidation().length) return false;
    setBusy(true);
    setReport(null);
    const id = persistedId;
    try {
      try {
        await updateProduct(id, productBody());
      } catch (err) {
        setReport({ tone: "error", title: "Product was not saved", lines: [errorMessage(err)] });
        pushToast({ title: "Save failed", description: errorMessage(err), tone: "error" });
        return false;
      }

      const problems: string[] = [];
      const keyToId = new Map<string, number>();
      const failedRows: VariantRow[] = [];
      const ordered = [...rows].sort((a, b) => Number(a.is_default) - Number(b.is_default));
      for (const r of ordered) {
        try {
          if (r.id != null) {
            const payload = variantPayload(r, true);
            if (savedVariantPayloads.current.get(r.id) === JSON.stringify(payload)) continue;
            await updateVariant(id, r.id, payload);
          } else {
            const res = await createVariant(id, variantPayload(r, true));
            keyToId.set(r.key, res.data.id);
          }
        } catch (err) {
          problems.push(`Variant ${r.sku || r.name}: ${errorMessage(err)}`);
          if (r.id == null) failedRows.push(r);
        }
      }

      const after = await afterPersist(id, keyToId, rows, false);
      problems.push(...after.problems);

      if (problems.length === 0 && (options.publish || options.asDraft)) {
        const target = options.publish ? "published" : "draft";
        if (product?.status !== target) {
          try {
            await transitionProduct(id, target);
          } catch (err) {
            problems.push(`Status change blocked: ${errorMessage(err)}`);
          }
        }
      }

      await reloadAfterSave(id, { media: after.items.filter((i) => i.kind !== "existing"), rows: failedRows });
      if (problems.length) {
        setReport({ tone: "warning", title: "Saved with problems", lines: problems });
        pushToast({ title: "Some changes need attention", description: problems[0], tone: "error" });
        return false;
      }
      setReport(null);
      pushToast({
        title: options.publish ? "Product saved and published" : "Product saved",
        description: after.pending ? `${after.pending} stock adjustment(s) await approval.` : undefined,
        tone: "success",
      });
      if (createdId != null && routeId == null) {
        navigate(`/commerce/catalog/products/${id}`, { replace: true });
      }
      return true;
    } catch (err) {
      pushToast({ title: "Save failed", description: errorMessage(err), tone: "error" });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(status: "published" | "draft" | "archived") {
    if (persistedId == null) return;
    if (dirty) {
      const ok = await saveEdit({ publish: status === "published", asDraft: status === "draft" });
      if (!ok || status !== "archived") return;
    }
    setBusy(true);
    try {
      await transitionProduct(persistedId, status);
      pushToast({ title: status === "published" ? "Product published" : status === "draft" ? "Moved to draft" : "Product archived", tone: "success" });
      const fresh = await getProduct(persistedId);
      hydrate(fresh.data);
    } catch (err) {
      setReport({ tone: "error", title: "Status change blocked", lines: [errorMessage(err)] });
      pushToast({ title: "Status change failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function onDuplicate() {
    if (persistedId == null) return;
    setBusy(true);
    try {
      const res = await duplicateProduct(persistedId);
      pushToast({ title: "Product duplicated as draft", tone: "success" });
      navigate(`/commerce/catalog/products/${res.data.id}`);
    } catch (err) {
      pushToast({ title: "Duplicate failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function onAi(kind: "description" | "seo") {
    if (persistedId == null) return;
    setBusy(true);
    setAiNote(null);
    try {
      const res = await aiSuggestProduct(persistedId, kind);
      if (!res.data.available) {
        setAiNote(res.data.reason ?? "AI unavailable");
        return;
      }
      const s = res.data.suggestion ?? {};
      setForm((prev) => ({
        ...prev,
        ...(kind === "description"
          ? {
              ...(typeof s.description === "string" ? { description: s.description } : {}),
              ...(typeof s.summary === "string" ? { summary: s.summary } : {}),
            }
          : {
              ...(typeof s.seo_title === "string" ? { seo_title: s.seo_title } : {}),
              ...(typeof s.seo_description === "string" ? { seo_description: s.seo_description } : {}),
              ...(typeof s.seo_keywords === "string" ? { seo_keywords: s.seo_keywords } : {}),
            }),
        ai_content_status: "pending_review",
      }));
      markDirty();
      setAiNote(`Suggestion from ${res.data.provider} — review before publishing (${res.data.ai_content_status}).`);
    } catch (err) {
      pushToast({ title: "AI assist failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function confirmDeleteVariant() {
    const row = deleteRow;
    if (!row || row.id == null || persistedId == null) return;
    setBusy(true);
    try {
      await deleteVariant(persistedId, row.id);
      setRows((prev) => normalizeDefault(prev.filter((r) => r.key !== row.key)));
      setMediaItems((prev) => prev.map((i) => (i.variantKey === row.key ? { ...i, variantKey: null } : i)));
      pushToast({ title: `Variant ${row.sku} deleted`, tone: "success" });
    } catch (err) {
      pushToast({
        title: "Variant not deleted",
        description: `${errorMessage(err)} You can set its status to Discontinued instead.`,
        tone: "error",
      });
    } finally {
      setBusy(false);
      setDeleteRow(null);
    }
  }

  const previewUrl = product?.slug ? `${env.storefrontUrl}/products/${product.slug}` : null;
  const variantImageRow = rows.find((r) => r.key === variantImageKey) ?? null;
  const axisAttributeIds = variable ? axes.map((a) => a.attribute_id) : [];
  const sectionLinks = PRODUCT_SECTIONS.filter((s) => (variable ? s.id !== "pricing" : s.id !== "variants"));

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  if (routeId != null && !product) {
    return <div className="surface-panel p-6 text-sm text-muted">Product not found.</div>;
  }

  const status = product?.status ?? "draft";
  const headerTitle = isCreate ? form.name.trim() || "Add product" : form.name || product?.name || "Product";
  const seoUrl = form.canonical_url || `${env.storefrontUrl}/products/${form.slug || slugify(form.name) || "product-slug"}`;

  return (
    <div className="space-y-4 pb-28" data-testid="product-editor" data-mode={isCreate ? "create" : "edit"}>
      <PageHeader
        crumbs={[
          { label: "Commerce", to: "/commerce/catalog/products" },
          { label: "Products", to: "/commerce/catalog/products" },
          { label: isCreate ? "Add product" : product?.name ?? "Product" },
        ]}
        title={headerTitle}
        description={
          isCreate
            ? "Fill in the product on one page. Images and stock are saved together with the draft."
            : "Edit every part of the product on one page. Save applies all sections."
        }
        actions={
          <>
            <StatusBadge status={status} />
            {!isCreate ? (
              <>
                <Link to={`/commerce/catalog/products/${persistedId}/view`}>
                  <Button variant="ghost">View</Button>
                </Link>
                {previewUrl ? (
                  <a href={previewUrl} target="_blank" rel="noreferrer">
                    <Button variant="secondary">Preview</Button>
                  </a>
                ) : null}
                <Button variant="secondary" disabled={busy} onClick={() => void onDuplicate()}>
                  Duplicate
                </Button>
              </>
            ) : null}
          </>
        }
      />

      <nav aria-label="Product editor sections" className="sticky top-0 z-20 -mx-1 flex gap-1 overflow-x-auto bg-[var(--color-canvas)]/95 px-1 py-1.5 backdrop-blur">
        {sectionLinks.map((s) => {
          const count = issuesBySection.get(s.id) ?? 0;
          return (
            <button
              key={s.id}
              type="button"
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                count ? "border-[var(--color-danger)] text-[var(--color-danger)]" : "border-[var(--color-border)] bg-white hover:border-[var(--color-primary)]"
              }`}
              onClick={() => scrollToSection(s.id)}
            >
              {s.label}
              {count ? ` (${count})` : ""}
            </button>
          );
        })}
      </nav>

      {issues.length > 0 ? (
        <div role="alert" className="rounded-[var(--radius-md)] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="font-semibold">Fix {issues.length} issue{issues.length === 1 ? "" : "s"} before saving</p>
          <ul className="mt-1 space-y-0.5">
            {issues.map((i) => (
              <li key={i.message}>
                <button type="button" className="text-left underline-offset-2 hover:underline" onClick={() => scrollToSection(i.section)}>
                  {i.message}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {report ? (
        <div
          role={report.tone === "error" ? "alert" : "status"}
          className={`rounded-[var(--radius-md)] border px-4 py-3 text-sm ${
            report.tone === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          <p className="font-semibold">{report.title}</p>
          <ul className="mt-1 list-disc pl-5">
            {report.lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          {createdId != null && routeId == null ? (
            <p className="mt-2">
              Your draft is safe. Fix the items above and press Save again, or{" "}
              <Link className="font-semibold underline" to={`/commerce/catalog/products/${createdId}`}>
                open the saved product
              </Link>
              .
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          <EditorCard id="info" title="Product information" issueCount={issuesBySection.get("info") ?? 0}>
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                label="Product name *"
                value={form.name}
                error={issues.find((i) => i.field === "name")?.message}
                onChange={(e) => patchForm("name", e.target.value)}
                className="md:col-span-2"
              />
              <Input
                label="URL slug"
                hint={`Storefront URL: /products/${form.slug || slugify(form.name) || "…"}`}
                value={form.slug}
                error={issues.find((i) => i.field === "slug")?.message}
                onChange={(e) => patchForm("slug", e.target.value)}
                placeholder={slugify(form.name) || "auto-generated-from-name"}
              />
              <Select label="Brand" value={form.brand_id} onChange={(e) => patchForm("brand_id", e.target.value)}>
                <option value="">No brand</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
              <fieldset className="md:col-span-2">
                <legend className="mb-1.5 text-sm font-medium">Product type</legend>
                <div className="grid gap-2 sm:grid-cols-3" role="radiogroup">
                  {(
                    [
                      ["simple", "Simple product", "One SKU, one price and one stock level."],
                      ["variable", "Variable product", "Variants such as color or size, each with its own SKU, price, stock and image."],
                      ["bundle", "Bundle", "Sold as one SKU made of several items."],
                    ] as const
                  ).map(([value, label, help]) => (
                    <label
                      key={value}
                      className={`flex cursor-pointer flex-col gap-0.5 rounded-[var(--radius-md)] border p-2.5 text-sm ${
                        form.product_type === value ? "border-[var(--color-primary)] bg-[var(--color-primary)]/5" : "border-[var(--color-border)]"
                      }`}
                    >
                      <span className="flex items-center gap-2 font-semibold">
                        <input
                          type="radio"
                          name="product_type"
                          value={value}
                          checked={form.product_type === value}
                          onChange={() => setProductType(value)}
                        />
                        {label}
                      </span>
                      <span className="text-xs text-muted">{help}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="md:col-span-2">
                <label htmlFor="product-summary" className="mb-1 block text-sm font-medium">
                  Short description
                </label>
                <textarea
                  id="product-summary"
                  maxLength={1000}
                  className="min-h-[72px] w-full rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2 text-sm"
                  value={form.summary}
                  onChange={(e) => patchForm("summary", e.target.value)}
                  placeholder="One or two sentences shown near the price and in product cards."
                />
                <p className="text-right text-xs text-muted tabular-nums">{form.summary.length}/1000</p>
              </div>
            </div>
          </EditorCard>

          <EditorCard id="images" title="Images" description="Thumbnail, gallery and variant images. Files upload when you save." issueCount={issuesBySection.get("images") ?? 0}>
            <ProductImagesSection
              items={mediaItems}
              onChange={changeMedia}
              onRemove={onMediaRemoved}
              createUrl={registry.create}
              variants={variable ? rows : []}
              showVariantLinks={variable}
              onRetry={persistedId != null ? () => void saveEdit() : undefined}
            />
          </EditorCard>

          {variable ? (
            <EditorCard
              id="variants"
              title="Variants"
              description="Generate combinations, then edit SKU, price, stock and image per variant."
              issueCount={issuesBySection.get("variants") ?? 0}
            >
              <VariantManager
                attributes={attributes}
                rows={rows}
                onRowsChange={changeRows}
                axes={axes}
                onAxesChange={(next) => {
                  setAxes(next);
                  markDirty();
                }}
                galleryItems={mediaItems}
                onPickImage={setVariantImageKey}
                onDeletePersisted={setDeleteRow}
                issues={issues}
                productName={form.name}
                canManageStock={canManageStock}
                warehouses={warehouses}
                warehouseId={warehouseId}
                onWarehouseChange={setWarehouseId}
                onRefreshAttributes={refreshAttributes}
              />
              <div className="mt-3 max-w-xs">
                <Input
                  label="Low-stock threshold"
                  inputMode="numeric"
                  value={form.low_stock_threshold}
                  onChange={(e) => patchForm("low_stock_threshold", e.target.value)}
                />
              </div>
            </EditorCard>
          ) : defaultRow ? (
            <EditorCard id="pricing" title="Price & stock" issueCount={issuesBySection.get("pricing") ?? 0}>
              <PriceStockSection
                row={defaultRow}
                onRowChange={patchDefaultRow}
                lowStockThreshold={form.low_stock_threshold}
                onLowStockChange={(v) => patchForm("low_stock_threshold", v)}
                issues={issues}
                canManageStock={canManageStock}
                warehouses={warehouses}
                warehouseId={warehouseId}
                onWarehouseChange={setWarehouseId}
              />
            </EditorCard>
          ) : null}

          <EditorCard id="description" title="Description">
            <RichTextEditor label="Full description" value={form.description} onChange={(html) => patchForm("description", html)} />
          </EditorCard>

          <EditorCard id="attributes" title="Attributes" description="Descriptive attributes used for filters and comparison. Each attribute can hold several values.">
            <AttributeValuesEditor
              attributes={attributes}
              values={attrValues}
              excludeAttributeIds={axisAttributeIds}
              onRefreshAttributes={refreshAttributes}
              onChange={(next) => {
                setAttrValues(next);
                markDirty();
              }}
            />
          </EditorCard>

          <EditorCard id="shipping" title="Shipping & warranty">
            <div className="grid gap-3 md:grid-cols-4">
              <Input label="Package weight (g)" inputMode="numeric" value={form.package_weight_grams} onChange={(e) => patchForm("package_weight_grams", e.target.value)} />
              <Input label="Length (mm)" inputMode="numeric" value={form.length_mm} onChange={(e) => patchForm("length_mm", e.target.value)} />
              <Input label="Width (mm)" inputMode="numeric" value={form.width_mm} onChange={(e) => patchForm("width_mm", e.target.value)} />
              <Input label="Height (mm)" inputMode="numeric" value={form.height_mm} onChange={(e) => patchForm("height_mm", e.target.value)} />
              <Input label="Shipping class" value={form.shipping_class} onChange={(e) => patchForm("shipping_class", e.target.value)} placeholder="e.g. standard, bulky" />
              <Input label="Warranty (months)" inputMode="numeric" value={form.warranty_months} onChange={(e) => patchForm("warranty_months", e.target.value)} />
              <Input
                label="Warranty terms"
                className="md:col-span-2"
                value={form.warranty_text}
                onChange={(e) => patchForm("warranty_text", e.target.value)}
                placeholder="Only state warranty terms you can verify."
              />
              <label className="flex items-center gap-2 text-sm md:col-span-4">
                <input type="checkbox" checked={form.is_fragile} onChange={(e) => patchForm("is_fragile", e.target.checked)} />
                Fragile — handle with care
              </label>
            </div>
          </EditorCard>

          <EditorCard id="advanced" title="Advanced" description="Specifications, linked products and AI assist." collapsible defaultOpen={Boolean(legacyTab && legacyTabToSection(legacyTab, form.product_type) === "advanced")}>
            <AdvancedSection
              specs={specs}
              onSpecsChange={(next) => {
                setSpecs(next);
                markDirty();
              }}
              relations={relations}
              onRelationsChange={(next) => {
                setRelations(next);
                markDirty();
              }}
              knownNames={knownProductNames}
              productId={persistedId}
              form={form}
              patchForm={patchForm}
              isCreate={isCreate}
              busy={busy}
              aiNote={aiNote}
              aiDraft={product?.ai_description_draft}
              onAi={(k) => void onAi(k)}
              onSaveDraftForAi={() => void saveCreate({ thenSection: "ai" })}
            />
          </EditorCard>
        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-12 lg:self-start" aria-label="Product settings">
          <EditorCard id="status" title="Status & visibility">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Status</span>
                <StatusBadge status={status} />
              </div>
              <Select label="Catalog visibility" value={form.visibility} onChange={(e) => patchForm("visibility", e.target.value)}>
                <option value="catalog">Shop and search</option>
                <option value="search">Search only</option>
                <option value="hidden">Hidden</option>
              </Select>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.search_visibility} onChange={(e) => patchForm("search_visibility", e.target.checked)} />
                Show in storefront search and listings
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.is_featured} onChange={(e) => patchForm("is_featured", e.target.checked)} />
                Featured product
              </label>
              {!isCreate ? (
                <div className="flex flex-wrap gap-2 border-t border-[var(--color-border)] pt-3">
                  {status !== "published" ? (
                    <Button size="sm" disabled={busy} onClick={() => void changeStatus("published")}>
                      Publish
                    </Button>
                  ) : (
                    <Button size="sm" variant="secondary" disabled={busy} onClick={() => void changeStatus("draft")}>
                      Unpublish
                    </Button>
                  )}
                  {status !== "archived" ? (
                    <Button size="sm" variant="ghost" className="text-[var(--color-danger)]" disabled={busy} onClick={() => void changeStatus("archived")}>
                      Archive
                    </Button>
                  ) : null}
                </div>
              ) : (
                <p className="text-xs text-muted">New products are saved as drafts. Use “Save & publish” to publish immediately.</p>
              )}
              {product?.updated_at ? <p className="text-[11px] text-muted">Last updated {new Date(product.updated_at).toLocaleString()}</p> : null}
            </div>
          </EditorCard>

          <EditorCard id="category" title="Categories & tags" issueCount={issuesBySection.get("category") ?? 0}>
            <div className="space-y-4">
              <CategorySelector
                categories={categories}
                primaryId={form.category_id}
                additionalIds={form.additional_category_ids}
                onChange={({ primaryId, additionalIds }) => {
                  setForm((prev) => ({ ...prev, category_id: primaryId, additional_category_ids: additionalIds }));
                  markDirty();
                }}
              />
              <TagInput label="Tags" value={form.tags} max={30} onChange={(next) => patchForm("tags", next)} hint="Internal merchandising tags (max 30)." />
            </div>
          </EditorCard>

          <EditorCard id="tax" title="VAT / tax">
            <Select label="Tax class" value={form.tax_class} onChange={(e) => patchForm("tax_class", e.target.value)}>
              {TAX_CLASSES.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
              {form.tax_class && !TAX_CLASSES.some(([v]) => v === form.tax_class) ? (
                <option value={form.tax_class}>{form.tax_class}</option>
              ) : null}
            </Select>
            <p className="mt-2 text-xs text-muted">Classification only — tax amounts are calculated at checkout by configured rules.</p>
          </EditorCard>

          <EditorCard id="seo" title="SEO" issueCount={issuesBySection.get("seo") ?? 0}>
            <div className="space-y-3">
              <div>
                <Input label="Meta title" value={form.seo_title} maxLength={255} onChange={(e) => patchForm("seo_title", e.target.value)} placeholder={form.name} />
                <p className={`text-right text-[11px] tabular-nums ${form.seo_title.length > 60 ? "text-[var(--color-warning)]" : "text-muted"}`}>
                  {form.seo_title.length}/60 recommended
                </p>
              </div>
              <div>
                <label htmlFor="product-seo-description" className="mb-1 block text-sm font-medium">
                  Meta description
                </label>
                <textarea
                  id="product-seo-description"
                  maxLength={512}
                  className="min-h-[80px] w-full rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2 text-sm"
                  value={form.seo_description}
                  onChange={(e) => patchForm("seo_description", e.target.value)}
                />
                <p className={`text-right text-[11px] tabular-nums ${form.seo_description.length > 160 ? "text-[var(--color-warning)]" : "text-muted"}`}>
                  {form.seo_description.length}/160 recommended
                </p>
              </div>
              <Input label="Keywords" value={form.seo_keywords} onChange={(e) => patchForm("seo_keywords", e.target.value)} />
              <Input label="Canonical URL" value={form.canonical_url} onChange={(e) => patchForm("canonical_url", e.target.value)} placeholder="https://…" />
              <AdminImageField
                label="Social share (OG) image"
                value={form.og_image_path}
                onChange={(v) => patchForm("og_image_path", v ?? "")}
                sources={["cms", "catalog"]}
                hint="1200×630 recommended. Falls back to the thumbnail when empty."
              />
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
                <p className="text-[11px] font-semibold uppercase text-muted">Search preview</p>
                <p className="truncate text-base text-blue-700">{form.seo_title || form.name || "Product title"}</p>
                <p className="truncate text-xs text-green-700">{seoUrl}</p>
                <p className="line-clamp-2 text-xs text-muted">{form.seo_description || form.summary || "Meta description preview…"}</p>
              </div>
            </div>
          </EditorCard>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--color-border)] bg-white/95 px-4 py-3 backdrop-blur" data-testid="product-editor-actions">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-muted">
            {isCreate ? "New product · not saved yet" : `${dirty ? "Unsaved changes" : "All changes saved"} · Product #${persistedId}`}
          </span>
          <div className="flex flex-wrap gap-2">
            {isCreate ? (
              <>
                <Link to="/commerce/catalog/products">
                  <Button variant="ghost">Cancel</Button>
                </Link>
                <Button variant="secondary" disabled={busy} onClick={() => void saveCreate()}>
                  {busy ? "Saving…" : "Save draft"}
                </Button>
                <Button disabled={busy} onClick={() => void saveCreate({ publish: true })}>
                  {busy ? "Saving…" : "Save & publish"}
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  disabled={busy || !dirty}
                  onClick={() => {
                    for (const i of mediaItems) if (i.kind === "file") registry.revoke(i.previewUrl);
                    setReport(null);
                    void load();
                  }}
                >
                  Discard changes
                </Button>
                <Button variant={status === "published" ? "secondary" : "primary"} disabled={busy} onClick={() => void saveEdit()}>
                  {busy ? "Saving…" : "Save"}
                </Button>
                {status !== "published" ? (
                  <Button disabled={busy} onClick={() => void saveEdit({ publish: true })}>
                    Save & publish
                  </Button>
                ) : null}
              </>
            )}
          </div>
        </div>
      </div>

      <VariantImageModal
        open={variantImageRow != null}
        row={variantImageRow}
        items={mediaItems}
        onChange={changeMedia}
        createUrl={registry.create}
        onClose={() => setVariantImageKey(null)}
      />

      <ConfirmDialog
        open={deleteRow != null}
        title="Delete variant?"
        message={`Delete ${deleteRow?.sku ?? "this variant"}? Variants referenced by orders cannot be deleted — set them to Discontinued instead.`}
        confirmLabel="Delete variant"
        danger
        onCancel={() => setDeleteRow(null)}
        onConfirm={() => void confirmDeleteVariant()}
      />
    </div>
  );
}
