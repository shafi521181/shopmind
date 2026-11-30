import { describe, expect, it } from "vitest";
import { buildCompareMatrix } from "./compare-matrix";
import type { Product } from "@/types/catalog";

function mini(
  id: string,
  attrs: { key: string; label: string; value: string }[],
): Product {
  return {
    id,
    slug: id,
    title: id,
    brandId: "b",
    categoryId: "c",
    imageUrl: "/placeholders/product.svg",
    imageAlt: id,
    price: { amount: 1, currency: "BDT" },
    availability: "in_stock",
    attributes: attrs,
    variants: [],
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("buildCompareMatrix", () => {
  it("aligns attributes and marks differences without inventing missing values", () => {
    const rows = buildCompareMatrix([
      mini("a", [
        { key: "anc", label: "Noise cancelling", value: "true" },
        { key: "connectivity", label: "Connectivity", value: "bluetooth" },
      ]),
      mini("b", [
        { key: "anc", label: "Noise cancelling", value: "false" },
      ]),
    ]);

    const anc = rows.find((r) => r.key === "anc");
    const connectivity = rows.find((r) => r.key === "connectivity");

    expect(anc?.differs).toBe(true);
    expect(anc?.cells.map((c) => c.value)).toEqual(["true", "false"]);
    expect(connectivity?.cells[0]?.missing).toBe(false);
    expect(connectivity?.cells[1]?.missing).toBe(true);
    expect(connectivity?.cells[1]?.value).toBeNull();
  });
});
