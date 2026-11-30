import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CatalogAttribute } from "@/services/catalog";
import {
  MAX_GENERATED_VARIANTS,
  emptyForm,
  emptyVariantRow,
  generateCombinations,
  joinPrice,
  normalizeDefault,
  splitPrice,
  validateEditor,
  variantPayload,
} from "@/features/catalog/product-editor/model";
import { persistMedia, persistStock } from "@/features/catalog/product-editor/persistence";
import { normalizePrimary, setPrimary, stageFiles, stageLibrary, type GalleryItem } from "@/components/media/galleryModel";
import { validateImageFile, validateImageReference } from "@/components/media/mediaUtils";
import { isSafeUrl, sanitizeRichText } from "@/lib/sanitize-html";

const svc = vi.hoisted(() => ({
  deleteMedia: vi.fn(async () => ({})),
  updateCatalogMedia: vi.fn(async () => ({})),
  uploadMedia: vi.fn(async () => ({ data: { id: 900 } })),
  attachLibraryMedia: vi.fn(async () => ({ data: { id: 901 } })),
  reorderMedia: vi.fn(async () => ({})),
  createAdjustment: vi.fn(async () => ({ data: { status: "posted" } })),
}));

vi.mock("@/services/catalog", () => ({
  deleteMedia: svc.deleteMedia,
  updateCatalogMedia: svc.updateCatalogMedia,
  uploadMedia: svc.uploadMedia,
  attachLibraryMedia: svc.attachLibraryMedia,
  reorderMedia: svc.reorderMedia,
}));

vi.mock("@/services/inventory", () => ({
  createAdjustment: svc.createAdjustment,
}));

const color: CatalogAttribute = {
  id: 1,
  name: "Color",
  code: "color",
  options: [
    { id: 11, value: "black", label: "Black" },
    { id: 12, value: "white", label: "White" },
  ],
} as CatalogAttribute;
const size: CatalogAttribute = {
  id: 2,
  name: "Size",
  code: "size",
  options: [
    { id: 21, value: "s", label: "S" },
    { id: 22, value: "m", label: "M" },
    { id: 23, value: "l", label: "L" },
  ],
} as CatalogAttribute;

const defaults = { skuBase: "tee", regular: "1200", sale: "", cost: "", weight: "" };

describe("variant combination generator", () => {
  it("builds the cartesian product with unique SKUs and option labels", () => {
    const res = generateCombinations(
      [
        { attribute_id: 1, option_ids: [11, 12] },
        { attribute_id: 2, option_ids: [21, 22, 23] },
      ],
      [color, size],
      [],
      defaults,
    );
    expect(res.error).toBeUndefined();
    expect(res.rows).toHaveLength(6);
    expect(res.rows.map((r) => r.sku)).toEqual([
      "TEE-BLACK-S",
      "TEE-BLACK-M",
      "TEE-BLACK-L",
      "TEE-WHITE-S",
      "TEE-WHITE-M",
      "TEE-WHITE-L",
    ]);
    expect(res.rows[0]!.name).toBe("Black / S");
    expect(new Set(res.rows.map((r) => r.key)).size).toBe(6);
  });

  it("skips combinations that already exist and avoids SKU collisions", () => {
    const existing = [
      emptyVariantRow({
        sku: "TEE-BLACK-S",
        options: [
          { attribute_id: 1, attribute_option_id: 11, value_text: null },
          { attribute_id: 2, attribute_option_id: 21, value_text: null },
        ],
      }),
      emptyVariantRow({ sku: "TEE-WHITE-S" }),
    ];
    const res = generateCombinations(
      [
        { attribute_id: 1, option_ids: [11, 12] },
        { attribute_id: 2, option_ids: [21] },
      ],
      [color, size],
      existing,
      defaults,
    );
    expect(res.skipped).toBe(1);
    expect(res.rows).toHaveLength(1);
    expect(res.rows[0]!.sku).toBe("TEE-WHITE-S-2");
  });

  it("refuses to generate more than the safety limit", () => {
    const many = Array.from({ length: 11 }, (_, i) => i + 100);
    const attr = { id: 9, name: "X", code: "x", options: many.map((id) => ({ id, value: `v${id}`, label: `V${id}` })) } as CatalogAttribute;
    const attr2 = { ...attr, id: 10 } as CatalogAttribute;
    const res = generateCombinations(
      [
        { attribute_id: 9, option_ids: many },
        { attribute_id: 10, option_ids: many },
      ],
      [attr, attr2],
      [],
      defaults,
    );
    expect(121).toBeGreaterThan(MAX_GENERATED_VARIANTS);
    expect(res.rows).toHaveLength(0);
    expect(res.error).toMatch(/121 variants/);
  });
});

describe("regular / sale price mapping", () => {
  it("maps a lower sale price to price + compare-at", () => {
    expect(joinPrice("1500", "1200")).toEqual({ price_amount_minor: 120000, compare_at_amount_minor: 150000 });
    expect(joinPrice("1500", "")).toEqual({ price_amount_minor: 150000, compare_at_amount_minor: null });
    expect(joinPrice("1500", "1600")).toEqual({ price_amount_minor: 150000, compare_at_amount_minor: null });
  });

  it("round-trips stored prices back to regular / sale", () => {
    expect(splitPrice(120000, 150000)).toEqual({ regular: "1500", sale: "1200" });
    expect(splitPrice(150000, null)).toEqual({ regular: "1500", sale: "" });
  });

  it("variant payload carries option values only when requested", () => {
    const row = emptyVariantRow({
      sku: " ab-1 ",
      regular: "10",
      options: [{ attribute_id: 1, attribute_option_id: 11, value_text: null }],
    });
    expect(variantPayload(row, true)).toMatchObject({
      sku: "ab-1",
      price_amount_minor: 1000,
      attribute_values: [{ attribute_id: 1, attribute_option_id: 11, value_text: null }],
    });
    expect(variantPayload(row, false)).not.toHaveProperty("attribute_values");
  });

  it("normalizes exactly one default variant", () => {
    const rows = normalizeDefault([emptyVariantRow(), emptyVariantRow()]);
    expect(rows.filter((r) => r.is_default)).toHaveLength(1);
  });
});

describe("editor validation", () => {
  const base = { isCreate: true, warehouseId: "", canManageStock: true };

  it("flags missing name, duplicate SKUs, sale >= regular and duplicate combinations", () => {
    const opts = [{ attribute_id: 1, attribute_option_id: 11, value_text: null }];
    const form = { ...emptyForm(), product_type: "variable" };
    const issues = validateEditor({
      ...base,
      form,
      rows: [
        emptyVariantRow({ sku: "A", name: "Black", regular: "100", sale: "100", options: opts }),
        emptyVariantRow({ sku: "a", name: "Black 2", regular: "100", options: opts }),
      ],
    });
    const messages = issues.map((i) => i.message).join("\n");
    expect(messages).toMatch(/Product name is required/);
    expect(messages).toMatch(/used more than once/);
    expect(messages).toMatch(/sale price must be lower/);
    expect(messages).toMatch(/same option combination/);
    expect(issues.every((i) => i.section === "info" || i.section === "variants")).toBe(true);
  });

  it("requires a warehouse and permission before stock is posted", () => {
    const form = { ...emptyForm(), name: "Kettle" };
    const row = emptyVariantRow({ sku: "K-1", regular: "50", stockQty: "5" });
    expect(validateEditor({ ...base, form, rows: [row] }).map((i) => i.message)).toContain(
      "Choose a warehouse for the stock quantities you entered.",
    );
    expect(validateEditor({ ...base, canManageStock: false, form, rows: [row] }).map((i) => i.message)).toContain(
      "You do not have permission to change stock (inventory.manage).",
    );
    expect(validateEditor({ ...base, warehouseId: "1", form, rows: [row] })).toEqual([]);
    expect(
      validateEditor({ ...base, warehouseId: "1", form, rows: [{ ...row, stockQty: "-1" }] }).map((i) => i.message),
    ).toContain("Product: opening stock cannot be negative.");
  });

  it("rejects non-http canonical URLs", () => {
    const form = { ...emptyForm(), name: "Kettle", canonical_url: "javascript:alert(1)" };
    const issues = validateEditor({ ...base, form, rows: [emptyVariantRow({ sku: "K", regular: "1" })] });
    expect(issues.map((i) => i.message)).toContain("Canonical URL must be an absolute http(s) URL.");
  });
});

describe("rich text sanitizer", () => {
  it("strips scripts, handlers, unsafe links and embeds while keeping formatting and tables", () => {
    const dirty =
      '<h2 onclick="x()">Title</h2><script>alert(1)</script><p style="color:red">Hi <strong>there</strong>' +
      '<a href="javascript:alert(1)">bad</a> <a href="https://ok.test" target="_top">ok</a></p>' +
      '<iframe src="https://evil.test"></iframe><img src="x" onerror="alert(1)"><img src="data:image/png;base64,AAA">' +
      "<table><tbody><tr><td colspan=\"2\">Cell</td></tr></tbody></table>";
    const clean = sanitizeRichText(dirty);
    expect(clean).not.toMatch(/script|onclick|onerror|iframe|javascript:|data:|style=/i);
    expect(clean).toContain("<h2>Title</h2>");
    expect(clean).toContain("<strong>there</strong>");
    expect(clean).toContain('href="https://ok.test"');
    expect(clean).toContain('rel="noopener noreferrer"');
    expect(clean).toContain('<td colspan="2">Cell</td>');
  });

  it("validates URL schemes", () => {
    expect(isSafeUrl("https://a.test/x.png", ["http", "https"])).toBe(true);
    expect(isSafeUrl("JaVaScRiPt:alert(1)", ["http", "https"])).toBe(false);
    expect(isSafeUrl(" java\tscr\nipt:alert(1)", ["http", "https"])).toBe(false);
    expect(isSafeUrl("mailto:a@b.test", ["http", "https", "mailto"])).toBe(true);
  });
});

describe("image validation & gallery model", () => {
  it("validates file type, size and URL references", () => {
    expect(validateImageFile(new File(["x"], "a.png", { type: "image/png" })).ok).toBe(true);
    expect(validateImageFile(new File(["x"], "a.gif", { type: "image/gif" })).ok).toBe(false);
    expect(validateImageFile(new File(["x"], "a.png", { type: "image/png" }), { maxBytes: 0 }).ok).toBe(false);
    expect(validateImageReference("https://cdn.test/a.webp").ok).toBe(true);
    expect(validateImageReference("catalog/og/a.webp").ok).toBe(true);
    expect(validateImageReference("javascript:alert(1)").ok).toBe(false);
    expect(validateImageReference("data:image/png;base64,AA").ok).toBe(false);
    expect(validateImageReference("//evil.test/a.png").ok).toBe(false);
    expect(validateImageReference('a.png" onerror="x').ok).toBe(false);
  });

  it("stages files (rejecting invalid ones) and keeps exactly one primary", () => {
    const create = vi.fn(() => "blob:preview");
    const { items, errors } = stageFiles(
      [new File(["x"], "a.png", { type: "image/png" }), new File(["x"], "b.txt", { type: "text/plain" })],
      create,
      { primary: true },
    );
    expect(items).toHaveLength(1);
    expect(errors).toHaveLength(1);
    expect(create).toHaveBeenCalledTimes(1);
    const lib = stageLibrary([{ source: "cms", id: 5, path: "cms/a.png", url: "https://x/a.png", alt: "A", filename: "a.png" }]);
    const all = normalizePrimary([...items, ...lib].map((i) => ({ ...i, isPrimary: false })));
    expect(all.filter((i) => i.isPrimary).map((i) => i.key)).toEqual([items[0]!.key]);
    expect(setPrimary(all, lib[0]!.key).filter((i) => i.isPrimary).map((i) => i.key)).toEqual([lib[0]!.key]);
  });
});

describe("save pipeline: media and stock", () => {
  beforeEach(() => vi.clearAllMocks());

  it("deletes removed media, uploads files, copies library picks, relinks variants and reorders with one primary", async () => {
    const items: GalleryItem[] = [
      { key: "m-1", kind: "existing", mediaId: 1, previewUrl: null, alt: "old", isPrimary: false, variantKey: "v-7", status: "idle" },
      {
        key: "f-1",
        kind: "file",
        file: new File(["x"], "new.png", { type: "image/png" }),
        previewUrl: "blob:1",
        alt: "Front",
        isPrimary: true,
        variantKey: "new-a",
        status: "idle",
      },
      {
        key: "l-1",
        kind: "library",
        library: { source: "cms", id: 5, path: "cms/a.png", url: "https://x/a.png", alt: "", filename: "a.png" },
        previewUrl: "https://x/a.png",
        alt: "",
        isPrimary: false,
        variantKey: null,
        status: "idle",
      },
    ];
    const ids: Record<string, number> = { "v-7": 7, "new-a": 8 };
    const result = await persistMedia({
      productId: 42,
      items,
      removedMediaIds: [3],
      originalVariantLinks: new Map([[1, null]]),
      variantIdForKey: (k) => (k ? ids[k] ?? null : null),
      onItem: vi.fn(),
    });

    expect(result.errors).toEqual([]);
    expect(svc.deleteMedia).toHaveBeenCalledWith(42, 3);
    expect(svc.updateCatalogMedia).toHaveBeenCalledWith(1, { product_variant_id: 7 });
    expect(svc.uploadMedia).toHaveBeenCalledWith(42, items[1]!.file, expect.objectContaining({ altText: "Front", productVariantId: 8 }));
    expect(svc.attachLibraryMedia).toHaveBeenCalledWith(42, expect.objectContaining({ source: "cms", source_media_id: 5, product_variant_id: null }));
    expect(svc.reorderMedia).toHaveBeenCalledWith(42, [
      { id: 1, sort_order: 0, is_primary: false, alt_text: "old" },
      { id: 900, sort_order: 1, is_primary: true, alt_text: "Front" },
      { id: 901, sort_order: 2, is_primary: false, alt_text: null },
    ]);
  });

  it("keeps a failed upload staged with its error", async () => {
    svc.uploadMedia.mockRejectedValueOnce(new Error("Network down"));
    const items: GalleryItem[] = [
      { key: "f-1", kind: "file", file: new File(["x"], "a.png", { type: "image/png" }), previewUrl: "blob:1", alt: "", isPrimary: true, variantKey: null, status: "idle" },
    ];
    const result = await persistMedia({
      productId: 42,
      items,
      removedMediaIds: [],
      originalVariantLinks: new Map(),
      variantIdForKey: () => null,
      onItem: vi.fn(),
    });
    expect(result.items[0]).toMatchObject({ kind: "file", status: "error", error: "Network down" });
    expect(result.errors[0]).toMatch(/Network down/);
    expect(svc.reorderMedia).not.toHaveBeenCalled();
  });

  it("posts opening stock and adjustments through inventory adjustments with idempotency keys", async () => {
    svc.createAdjustment.mockResolvedValueOnce({ data: { status: "posted" } }).mockResolvedValueOnce({ data: { status: "pending_approval" } });
    const res = await persistStock({
      productId: 42,
      warehouseId: 3,
      batchKey: "b1",
      rows: [
        emptyVariantRow({ key: "new-a", sku: "A", stockQty: "10" }),
        emptyVariantRow({ key: "v-7", id: 7, sku: "B", stockQty: "-2" }),
        emptyVariantRow({ key: "new-c", sku: "C", stockQty: "" }),
      ],
      variantIdForKey: (k) => ({ "new-a": 8, "v-7": 7 })[k] ?? null,
    });
    expect(res).toEqual({ posted: 1, pending: 1, errors: [] });
    expect(svc.createAdjustment).toHaveBeenNthCalledWith(1, expect.objectContaining({
      warehouse_id: 3,
      product_variant_id: 8,
      quantity_delta: 10,
      reason_code: "opening_stock",
      idempotency_key: "pe-b1-8",
    }));
    expect(svc.createAdjustment).toHaveBeenNthCalledWith(2, expect.objectContaining({
      product_variant_id: 7,
      quantity_delta: -2,
      reason_code: "manual_adjustment",
    }));
  });
});
