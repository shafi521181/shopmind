import { describe, expect, it } from "vitest";
import { followUps, parseComparison, parseHistory, parseProducts } from "./parse";

describe("concierge parse contracts", () => {
  it("keeps only authoritative catalog product fields and drops incomplete rows", () => {
    const products = parseProducts([
      {
        id: 9,
        title: "Published Tee",
        slug: "published-tee",
        price_amount_minor: 150000,
        compare_at_amount_minor: 180000,
        currency_code: "BDT",
        availability: "in_stock",
        image_url: "http://127.0.0.1:8000/storage/catalog/tee.png",
        category: { name: "Apparel" },
        variants: [
          {
            id: 91,
            name: "M",
            price_amount_minor: 150000,
            currency_code: "BDT",
            availability: "low_stock",
            matches_request: true,
          },
        ],
      },
      { id: 0, title: "Invalid" },
      { id: 3, title: "" },
      { name: "No id fixture" },
    ]);

    expect(products).toHaveLength(1);
    expect(products[0]).toMatchObject({
      id: 9,
      title: "Published Tee",
      slug: "published-tee",
      priceAmountMinor: 150000,
      compareAtAmountMinor: 180000,
      availability: "in_stock",
      category: "Apparel",
      variants: [{ id: 91, name: "M", availability: "low_stock", matchesRequest: true }],
    });
  });

  it("parses compare rows from catalog attributes only", () => {
    const comparison = parseComparison({
      disclaimer: "Comparison uses verified catalog attributes only.",
      attributes: [
        { attribute: "Price", values: { a: "৳1,500", b: "৳1,900" } },
        { attribute: "Stock", values: { a: "In stock", b: "Low stock" } },
        { attribute: "Empty", values: {} },
      ],
    });
    expect(comparison?.disclaimer).toContain("verified catalog");
    expect(comparison?.rows).toEqual([
      { attribute: "Price", values: ["৳1,500", "৳1,900"] },
      { attribute: "Stock", values: ["In stock", "Low stock"] },
    ]);
  });

  it("restores chat history roles without inventing products", () => {
    expect(
      parseHistory({
        messages: [
          { id: 1, role: "user", content: "Show shirts" },
          { id: 2, role: "assistant", content: "Found published products." },
          { id: 3, role: "system", content: "ignore" },
        ],
      }),
    ).toEqual([
      { id: "1", role: "user", content: "Show shirts", products: [] },
      { id: "2", role: "assistant", content: "Found published products.", products: [] },
    ]);
    expect(followUps(["A", "", 3, "B"])).toEqual(["A", "B"]);
  });
});
