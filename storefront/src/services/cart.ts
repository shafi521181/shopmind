import { FIXTURE_COUPONS } from "@/config/checkout";
import { fixtureProducts } from "@/data/fixtures/catalog";
import { fixtureShippingMethods } from "@/data/fixtures/shipping";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";
import type { CartLine } from "@/types/commerce-session";
import type {
  CartLineDetail,
  CartLineIssue,
  CartSnapshot,
  CouponState,
} from "@/types/checkout";

function money(amount: number, currency = "BDT") {
  return { amount: Math.max(0, Math.round(amount)), currency };
}

function assertFixtureCartAllowed(op: string): void {
  if (checkoutFixturesEnabled()) return;
  throw new Error(
    `[cart] ${op} requires checkout fixtures (local/test only). Production uses live cart/coupon APIs.`,
  );
}

export function validateCouponCode(
  code: string,
  subtotalAmount: number,
): CouponState {
  assertFixtureCartAllowed("validateCouponCode");
  const normalized = code.trim().toUpperCase();
  if (!normalized) return { status: "none" };
  const rule = FIXTURE_COUPONS[normalized];
  if (!rule) {
    return {
      status: "invalid",
      code: normalized,
      message: "Coupon not recognized in the development adapter.",
    };
  }
  const discount =
    rule.type === "fixed"
      ? rule.value
      : Math.floor((subtotalAmount * rule.value) / 100);
  return {
    status: "applied",
    code: normalized,
    label: rule.label,
    discount: money(Math.min(discount, subtotalAmount)),
  };
}

/**
 * Build authoritative cart snapshot from line storage + catalog fixtures.
 * Development adapter — not a live commerce engine.
 */
export function buildCartSnapshot(
  lines: CartLine[],
  options?: {
    couponCode?: string;
    shippingMethodId?: string;
    /** Demo: mark specific line reservation expired */
    expiredLineIds?: string[];
  },
): CartSnapshot {
  assertFixtureCartAllowed("buildCartSnapshot");
  const details: CartLineDetail[] = [];
  const warnings: string[] = [];
  const unavailableLineIds: string[] = [];

  for (const line of lines) {
    const product = fixtureProducts.find((p) => p.id === line.productId);
    const issues: CartLineIssue[] = [];

    if (!product) {
      unavailableLineIds.push(line.id);
      details.push({
        id: line.id,
        productId: line.productId,
        variantId: line.variantId,
        quantity: line.quantity,
        title: "Unavailable product",
        slug: "",
        variantLabel: "—",
        sku: "—",
        imageUrl: "/placeholders/product.svg",
        imageAlt: "Unavailable",
        unitPrice: money(0),
        lineTotal: money(0),
        availability: "out_of_stock",
        issues: ["missing_product"],
        variantOptions: [],
      });
      continue;
    }

    const variant =
      product.variants.find((v) => v.id === line.variantId) ?? product.variants[0];
    if (!variant) {
      issues.push("missing_product");
    }

    const availability = variant?.availability ?? product.availability;
    if (availability === "out_of_stock" || !variant) {
      issues.push("unavailable");
      unavailableLineIds.push(line.id);
    }

    if (options?.expiredLineIds?.includes(line.id)) {
      issues.push("reservation_expired");
      unavailableLineIds.push(line.id);
      warnings.push(
        `${product.title}: stock reservation expired (fixture). Update quantity or remove the item.`,
      );
    }

    // Demo price-change detection: if stored qty line references a known demo SKU pattern
    // we don't invent live price deltas — only surface when adapter opts in later.

    details.push({
      id: line.id,
      productId: product.id,
      variantId: variant?.id ?? line.variantId,
      quantity: line.quantity,
      title: product.title,
      slug: product.slug,
      variantLabel: variant?.label ?? "Default",
      sku: variant?.sku ?? "—",
      imageUrl: product.imageUrl,
      imageAlt: product.imageAlt,
      unitPrice: variant?.price ?? product.price,
      lineTotal: money((variant?.price.amount ?? 0) * line.quantity),
      availability,
      issues,
      variantOptions: product.variants.map((v) => ({
        id: v.id,
        label: v.label,
        availability: v.availability,
      })),
    });
  }

  const subtotalAmount = details
    .filter((d) => !d.issues.includes("unavailable") && !d.issues.includes("missing_product"))
    .reduce((sum, d) => sum + d.lineTotal.amount, 0);

  const coupon = options?.couponCode
    ? validateCouponCode(options.couponCode, subtotalAmount)
    : ({ status: "none" } as CouponState);

  const discountAmount =
    coupon.status === "applied" ? coupon.discount.amount : 0;

  const shipping = fixtureShippingMethods.find(
    (m) => m.id === (options?.shippingMethodId ?? "standard"),
  );
  const shippingEstimate = shipping?.fee ?? money(80);
  const afterDiscount = Math.max(0, subtotalAmount - discountAmount);
  const totalAmount =
    details.length === 0 ? 0 : afterDiscount + shippingEstimate.amount;

  if (unavailableLineIds.length) {
    warnings.push("Some items are unavailable and must be removed before checkout.");
  }

  return {
    source: "fixture",
    currency: "BDT",
    lines: details,
    unavailableLineIds: [...new Set(unavailableLineIds)],
    subtotal: money(subtotalAmount),
    discount: money(discountAmount),
    shippingEstimate: details.length ? shippingEstimate : null,
    shippingEstimateNote: shipping
      ? `${shipping.label} · ${shipping.etaLabel}`
      : "Shipping estimate from fixture methods — confirmed at checkout.",
    total: money(totalAmount),
    coupon,
    warnings,
    checkoutAllowed:
      details.length > 0 &&
      unavailableLineIds.length === 0 &&
      details.every((d) => d.quantity > 0),
  };
}
