import { describe, expect, it } from "vitest";
import { buildCartSnapshot, validateCouponCode } from "./cart";
import { fixtureProducts } from "@/data/fixtures/catalog";

describe("validateCouponCode", () => {
  it("applies fixture coupon and rejects unknown codes", () => {
    const ok = validateCouponCode("welcome100", 5000);
    expect(ok.status).toBe("applied");
    if (ok.status === "applied") {
      expect(ok.discount.amount).toBe(100);
    }
    const bad = validateCouponCode("NOPE", 5000);
    expect(bad.status).toBe("invalid");
  });
});

describe("buildCartSnapshot", () => {
  it("marks unavailable lines and blocks checkout", () => {
    const oos = fixtureProducts.find((p) => p.availability === "out_of_stock");
    expect(oos).toBeTruthy();
    const snapshot = buildCartSnapshot([
      {
        id: "line-1",
        productId: oos!.id,
        variantId: oos!.variants[0]!.id,
        quantity: 1,
        addedAt: new Date().toISOString(),
      },
    ]);
    expect(snapshot.checkoutAllowed).toBe(false);
    expect(snapshot.unavailableLineIds).toContain("line-1");
  });

  it("builds totals from authoritative fixture prices", () => {
    const product = fixtureProducts.find((p) => p.availability === "in_stock")!;
    const variant = product.variants.find((v) => v.availability === "in_stock")!;
    const snapshot = buildCartSnapshot(
      [
        {
          id: "line-2",
          productId: product.id,
          variantId: variant.id,
          quantity: 2,
          addedAt: new Date().toISOString(),
        },
      ],
      { couponCode: "WELCOME100", shippingMethodId: "standard" },
    );
    expect(snapshot.source).toBe("fixture");
    expect(snapshot.subtotal.amount).toBe(variant.price.amount * 2);
    expect(snapshot.checkoutAllowed).toBe(true);
    expect(snapshot.total.amount).toBe(
      variant.price.amount * 2 - 100 + (snapshot.shippingEstimate?.amount ?? 0),
    );
  });
});
