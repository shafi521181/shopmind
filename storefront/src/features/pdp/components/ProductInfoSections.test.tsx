import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ProductInfoSections } from "@/features/pdp/components/ProductInfoSections";
import { mapProductDetail } from "@/lib/mappers/catalog";

afterEach(() => cleanup());

describe("ProductInfoSections description", () => {
  it("renders the admin rich-text description as sanitized HTML", () => {
    const product = mapProductDetail({
      id: 17,
      name: "Linen Shirt",
      slug: "linen-shirt",
      price: { amount_minor: 199000, currency_code: "BDT", compare_at_amount_minor: 240000 },
      description:
        '<h2>Why linen</h2><p onclick="alert(1)">Cool <strong>breathable</strong></p><script>alert(1)</script>' +
        "<table><thead><tr><th>Size</th></tr></thead><tbody><tr><td>S</td></tr></tbody></table>" +
        '<a href="javascript:alert(1)">bad</a>',
      attributes: [
        { code: "material", name: "Material", value: "Linen", product_variant_id: null },
        { code: "color", name: "Color", value: "Black", product_variant_id: 17 },
        { code: "color", name: "Color", value: "White", product_variant_id: 18 },
      ],
    });

    render(<ProductInfoSections product={product} />);

    const body = screen.getByTestId("pdp-description");
    expect(body.querySelector("h2")?.textContent).toBe("Why linen");
    expect(body.querySelector("table td")?.textContent).toBe("S");
    expect(body.querySelector("strong")?.textContent).toBe("breathable");
    expect(body.innerHTML).not.toMatch(/script|onclick|javascript:/i);
  });

  it("keeps plain-text descriptions as escaped paragraphs", () => {
    const product = mapProductDetail({
      id: 1,
      name: "Mug",
      slug: "mug",
      price: { amount_minor: 1000, currency_code: "BDT" },
      description: "Fits cups 3 < 4 inches\n\nLine two",
    });
    render(<ProductInfoSections product={product} />);
    const body = screen.getByTestId("pdp-description");
    expect(body.querySelectorAll("p")).toHaveLength(2);
    expect(body.textContent).toContain("3 < 4 inches");
  });
});
