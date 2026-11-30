import { describe, expect, it } from "vitest";
import { apiAssetUrl, mapBrand, mapFacets, mapProductCard, mapProductDetail, moneyFromContract } from "@/lib/mappers/catalog";
import type { ProductCardContract, ProductDetailContract } from "@/types/contracts";

describe("catalog mappers", () => {
  it("maps amount_minor to major Money without inventing stock", () => {
    const money = moneyFromContract({
      amount_minor: 12500,
      currency_code: "BDT",
      formatted: "125.00",
    });
    expect(money).toEqual({ amount: 125, currency: "BDT" });
  });

  it("maps Laravel product card to storefront Product contract", () => {
    const card: ProductCardContract = {
      id: 42,
      name: "Demo Laptop",
      slug: "demo-laptop",
      summary: "Summary",
      brand: { id: 1, name: "Acme", slug: "acme" },
      category: { id: 2, name: "Laptops", slug: "laptops" },
      price: { amount_minor: 99900, currency_code: "BDT", formatted: "999.00" },
      primary_image: { url: "/img.jpg", alt: "Laptop" },
      published_at: "2026-01-01T00:00:00+00:00",
    };
    const product = mapProductCard(card);
    expect(product.id).toBe("42");
    expect(product.title).toBe("Demo Laptop");
    expect(product.price.amount).toBe(999);
    expect(product.availability).toBe("unknown");
  });

  it("sends storage files to the configured API origin", () => {
    const rewritten = apiAssetUrl("http://127.0.0.1:8000/storage/catalog/a.png");
    expect(rewritten).toContain("/storage/catalog/a.png");
    expect(rewritten).not.toContain(":8000");
    expect(apiAssetUrl("https://cdn.test/white.webp")).toBe("https://cdn.test/white.webp");
  });

  it("maps specifications into storefront PDP attributes list alongside attribute values", () => {
    const detail: ProductDetailContract = {
      id: 42,
      name: "Demo Laptop",
      slug: "demo-laptop",
      summary: "Summary",
      description: "Full description",
      price: { amount_minor: 99900, currency_code: "BDT", formatted: "999.00" },
      attributes: [{ code: "color", name: "Color", value: "Matte Black" }],
      specifications: [{ group_name: "Hardware", label: "RAM", value: "16GB" }],
    };
    const mapped = mapProductDetail(detail);
    expect(mapped.attributes.some((a) => a.label === "Color" && a.value === "Matte Black")).toBe(true);
    expect(mapped.attributes.some((a) => a.label === "Hardware · RAM" && a.value === "16GB")).toBe(true);
  });

  it("merges variant option rows into one attribute line and attaches options + images to variants", () => {
    const detail: ProductDetailContract = {
      id: 7,
      name: "Tee",
      slug: "tee",
      price: { amount_minor: 90000, currency_code: "BDT" },
      variants: [
        { id: 70, sku: "TEE-BLACK-S", name: "Black / S", price: { amount_minor: 75000, currency_code: "BDT", compare_at_amount_minor: 90000 } },
        { id: 71, sku: "TEE-WHITE-S", name: "White / S", price: { amount_minor: 90000, currency_code: "BDT" } },
      ],
      attributes: [
        { code: "material", name: "Material", value: "Cotton", product_variant_id: null },
        { code: "color", name: "Color", value: "Black", product_variant_id: 70 },
        { code: "size", name: "Size", value: "S", product_variant_id: 70 },
        { code: "color", name: "Color", value: "White", product_variant_id: 71 },
        { code: "size", name: "Size", value: "S", product_variant_id: 71 },
      ],
      media: [
        { url: "https://cdn.test/front.webp", alt_text: "Front view", is_primary: true, product_variant_id: null },
        { url: "https://cdn.test/white.webp", alt_text: "White tee", product_variant_id: 71 },
      ],
    };
    const mapped = mapProductDetail(detail);
    expect(mapped.attributes).toEqual([
      { key: "material", label: "Material", value: "Cotton" },
      { key: "color", label: "Color", value: "Black, White" },
      { key: "size", label: "Size", value: "S" },
    ]);
    expect(mapped.variants[0]!.attributes).toEqual([
      { key: "color", label: "Color", value: "Black" },
      { key: "size", label: "Size", value: "S" },
    ]);
    expect(mapped.variants[0]!.compareAtPrice?.amount).toBe(900);
    expect(mapped.variants[1]!.imageUrl).toBe("https://cdn.test/white.webp");
    expect(mapped.gallery[0]!.alt).toBe("Front view");
  });

  it("maps live stock status, default variant and image alt text from the card", () => {
    const product = mapProductCard({
      id: 9,
      name: "Silk Scarf",
      slug: "silk-scarf",
      price: { amount_minor: 450000, currency_code: "BDT", compare_at_amount_minor: 600000 },
      primary_image: { url: "https://cdn.test/scarf.webp", alt_text: "Folded silk scarf" },
      availability: "low_stock",
      variant_count: 3,
      default_variant: { id: 91, sku: "SCARF-RED", name: "Red", availability: "low_stock" },
    });
    expect(product.availability).toBe("low_stock");
    expect(product.dataSource).toBe("api");
    expect(product.variantCount).toBe(3);
    expect(product.imageAlt).toBe("Folded silk scarf");
    expect(product.variants[0]).toMatchObject({ id: "91", sku: "SCARF-RED" });
    expect(product.compareAtPrice?.amount).toBe(6000);
  });

  it("maps facets to filter keys with real counts and major-unit price bounds", () => {
    const facets = mapFacets({
      categories: [{ id: 1, name: "Fashion", slug: "fashion", count: 13 }],
      brands: [{ id: 2, name: "Studio", slug: "studio", count: 8 }],
      availability: [
        { value: "in_stock", count: 5 },
        { value: "out_of_stock", count: 11 },
      ],
      price: { min_minor: 125050, max_minor: 999999, currency_code: "BDT" },
      attributes: [
        { code: "color", name: "Color", options: [{ value: "black", label: "Black", count: 2 }] },
        { code: "empty", name: "Empty", options: [] },
      ],
    });
    expect(facets.map((f) => f.key)).toEqual(["category", "brand", "availability", "price", "attr.color"]);
    expect(facets.find((f) => f.key === "availability")!.options).toEqual([
      { value: "in_stock", label: "In stock", count: 5 },
      { value: "out_of_stock", label: "Out of stock", count: 11 },
    ]);
    expect(facets.find((f) => f.key === "price")).toMatchObject({ min: 1250, max: 10000 });
  });

  it("maps brand product counts without inventing a logo", () => {
    expect(mapBrand({ id: 3, slug: "studio", name: "Studio", products_count: 8, logo_url: null })).toEqual({
      id: "3",
      slug: "studio",
      name: "Studio",
      description: undefined,
      productCount: 8,
    });
  });

  it("prefers eligible B2B unit price on PDP variants and keeps catalog as compare", () => {
    const mapped = mapProductDetail({
      id: 50,
      name: "Corp Widget",
      slug: "corp-widget",
      price: { amount_minor: 100000, currency_code: "BDT" },
      variants: [
        {
          id: 501,
          sku: "CORP-1",
          name: "Default",
          is_default: true,
          price: { amount_minor: 100000, currency_code: "BDT" },
          b2b_pricing: {
            unit_price_amount_minor: 80000,
            pricing_source: "contract",
            currency_code: "BDT",
            company_id: 9,
          },
        },
      ],
    });
    expect(mapped.price.amount).toBe(800);
    expect(mapped.compareAtPrice?.amount).toBe(1000);
    expect(mapped.variants[0]!.pricingSource).toBe("contract");
    expect(mapped.variants[0]!.catalogPrice?.amount).toBe(1000);
    expect(mapped.badges).toContain("Corporate price");
  });
});
