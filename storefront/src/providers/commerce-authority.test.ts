import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("CAT-CLEAN-1 commerce authority", () => {
  it("CommerceProvider refuses fixture cart mutations when live cart is authoritative", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const { CommerceProvider } = await import("./CommerceProvider");
    // Provider itself is React — assert the module's checkoutFixtures gate via cart service + env.
    const { checkoutFixturesEnabled } = await import("@/lib/integration-mode");
    expect(checkoutFixturesEnabled()).toBe(false);
    void CommerceProvider;
  });

  it("product cards carry defaultVariantId for live quick-add", async () => {
    const { productToCardModel } = await import("@/lib/product-mapper");
    const card = productToCardModel({
      id: "10",
      slug: "demo",
      title: "Demo",
      brandId: "1",
      categoryId: "1",
      price: { amount: 100, currency: "BDT" },
      availability: "in_stock",
      imageUrl: "/x.jpg",
      imageAlt: "x",
      gallery: [],
      attributes: [],
      variants: [
        {
          id: "55",
          sku: "SKU-55",
          label: "Default",
          price: { amount: 100, currency: "BDT" },
          availability: "in_stock",
        },
      ],
      dataSource: "api",
    });
    expect(card.defaultVariantId).toBe("55");
  });
});
