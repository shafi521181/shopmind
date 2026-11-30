import { ORDERS_STORAGE_KEY, PLACE_ORDER_LOCK_KEY } from "@/config/checkout";
import { fixtureShippingMethods } from "@/data/fixtures/shipping";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";
import { buildCartSnapshot } from "@/services/cart";
import type { CartLine } from "@/types/commerce-session";
import type {
  CheckoutDraft,
  OrderRecord,
  PlaceOrderRequest,
  PlaceOrderResponse,
  TrackOrderRequest,
  TrackOrderResponse,
} from "@/types/checkout";

function money(amount: number, currency = "BDT") {
  return { amount: Math.max(0, Math.round(amount)), currency };
}

function readOrders(): OrderRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as OrderRecord[]) : [];
  } catch {
    return [];
  }
}

function writeOrders(orders: OrderRecord[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

export function validateCheckoutDraft(draft: CheckoutDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
    errors.email = "Enter a valid email.";
  }
  if (draft.contactName.trim().length < 2) {
    errors.contactName = "Enter your name.";
  }
  if (!/^01[3-9]\d{8}$/.test(draft.phone.replace(/\s+/g, ""))) {
    errors.phone = "Enter a valid Bangladesh mobile (01XXXXXXXXX).";
  }
  if (draft.address.name.trim().length < 2) {
    errors["address.name"] = "Recipient name is required.";
  }
  if (!/^01[3-9]\d{8}$/.test(draft.address.phone.replace(/\s+/g, ""))) {
    errors["address.phone"] = "Enter a valid delivery phone.";
  }
  if (draft.address.addressLine1.trim().length < 5) {
    errors["address.addressLine1"] = "Enter a fuller street address.";
  }
  if (!draft.address.division) errors["address.division"] = "Select a division.";
  if (!draft.address.district) errors["address.district"] = "Select a district.";
  if (!draft.address.area) errors["address.area"] = "Select an area.";
  return errors;
}

function orderRef(): string {
  const n = Math.floor(100000 + Math.random() * 900000);
  return `SM-FIX-${n}`;
}

/**
 * Place-order adapter.
 * Production / live checkout: Laravel session submit only — never fixture orders.
 * Fixture adapter: explicit local/test only via checkoutFixturesEnabled().
 * Never treats browser-side payment redirects as confirmed success without API status.
 */
export async function placeOrder(
  request: PlaceOrderRequest,
): Promise<PlaceOrderResponse> {
  if (!checkoutFixturesEnabled()) {
    try {
      const { liveStartCheckout, liveSubmitCheckout } = await import("@/services/live/checkout-api");
      const started = await liveStartCheckout({
        email: request.draft.email,
        phone: request.draft.phone,
        shipping_address: {
          name: request.draft.address.name,
          phone: request.draft.address.phone,
          line1: request.draft.address.addressLine1,
          line2: request.draft.address.addressLine2 ?? null,
          division: request.draft.address.division,
          district: request.draft.address.district,
          area: request.draft.address.area,
          country_code: "BD",
        },
        shipping_method_code: request.draft.shippingMethodId,
        payment_method_code: request.draft.paymentMethodId,
        idempotency_key: request.idempotencyKey,
      });
      const token = started.data.checkout_token ?? started.data.token;
      if (!token) {
        return {
          ok: false,
          source: "api",
          code: "failed",
          message: "Checkout session token missing from API.",
        };
      }
      const submitted = await liveSubmitCheckout(token, {
        idempotency_key: request.idempotencyKey,
      });
      const order = submitted.data as {
        order_number?: string;
        payment_status?: string;
        status?: string;
        totals?: { total_amount_minor?: number; currency_code?: string };
      };
      const orderNumber = order.order_number ?? token;
      const rawPay = order.payment_status ?? "pending";
      const paymentStatus =
        rawPay === "paid" || rawPay === "failed" || rawPay === "refunded" || rawPay === "partially_paid"
          ? rawPay
          : "pending";
      const totalMinor = order.totals?.total_amount_minor ?? 0;
      return {
        ok: true,
        source: "api",
        orderId: orderNumber,
        orderRef: orderNumber,
        accessToken: token,
        paymentStatus,
        fulfillmentStatus: "processing",
        total: money(Math.round(totalMinor / 100), order.totals?.currency_code ?? "BDT"),
        message:
          paymentStatus === "pending"
            ? "Order placed — payment status pending provider confirmation. Do not assume success from the browser alone."
            : "Order placed via Laravel checkout.",
      };
    } catch (err) {
      return {
        ok: false,
        source: "api",
        code: "failed",
        message: err instanceof Error ? err.message : "Checkout failed",
      };
    }
  }

  await new Promise((r) => setTimeout(r, 350));

  if (typeof window !== "undefined") {
    const lock = window.sessionStorage.getItem(PLACE_ORDER_LOCK_KEY);
    if (lock === request.idempotencyKey) {
      const existing = readOrders().find(
        (o) => o.id === window.sessionStorage.getItem(`${PLACE_ORDER_LOCK_KEY}:order`),
      );
      if (existing) {
        return {
          ok: true,
          source: "fixture",
          orderId: existing.id,
          orderRef: existing.orderRef,
          accessToken: existing.accessToken,
          paymentStatus: existing.paymentStatus,
          fulfillmentStatus: existing.fulfillmentStatus,
          total: existing.total,
          message: "Duplicate submission ignored — returning the same fixture order.",
        };
      }
      return {
        ok: false,
        source: "fixture",
        code: "duplicate",
        message: "Order submission already in progress. Wait a moment, then check confirmation.",
      };
    }
  }

  const fieldErrors = validateCheckoutDraft(request.draft);
  if (Object.keys(fieldErrors).length) {
    return {
      ok: false,
      source: "fixture",
      code: "validation",
      message: "Fix the highlighted fields.",
      fieldErrors,
    };
  }

  if (!request.cartLines.length) {
    return {
      ok: false,
      source: "fixture",
      code: "empty_cart",
      message: "Your bag is empty.",
    };
  }

  if (request.reservationExpired) {
    return {
      ok: false,
      source: "fixture",
      code: "reservation_expired",
      message:
        "A stock reservation expired (fixture). Return to cart, refresh quantities, and try again.",
    };
  }

  const lines: CartLine[] = request.cartLines.map((l) => ({
    id: l.id,
    productId: l.productId,
    variantId: l.variantId,
    quantity: l.quantity,
    addedAt: new Date().toISOString(),
  }));

  const snapshot = buildCartSnapshot(lines, {
    couponCode: request.couponCode,
    shippingMethodId: request.draft.shippingMethodId,
  });

  if (!snapshot.checkoutAllowed) {
    return {
      ok: false,
      source: "fixture",
      code: "unavailable",
      message: "Some cart items are unavailable. Update your bag before placing the order.",
    };
  }

  const shipping = fixtureShippingMethods.find(
    (m) => m.id === request.draft.shippingMethodId,
  );
  const shippingFee = shipping?.fee ?? money(80);
  const discount = snapshot.discount;
  const subtotal = snapshot.subtotal;
  const total = money(subtotal.amount - discount.amount + shippingFee.amount);

  const paymentStatus =
    request.draft.paymentMethodId === "cod" ? "cod_pending" : "pending";
  const fulfillmentStatus = "confirmed";

  const order: OrderRecord = {
    source: "fixture",
    id: crypto.randomUUID(),
    orderRef: orderRef(),
    accessToken: crypto.randomUUID().replace(/-/g, ""),
    email: request.draft.email.trim().toLowerCase(),
    createdAt: new Date().toISOString(),
    mode: request.draft.mode,
    paymentMethodId: request.draft.paymentMethodId,
    paymentStatus,
    fulfillmentStatus,
    shippingMethodId: request.draft.shippingMethodId,
    shippingFee,
    address: {
      ...request.draft.address,
      phone: request.draft.address.phone.replace(/\s+/g, ""),
    },
    lines: snapshot.lines.map((l) => ({
      title: l.title,
      variantLabel: l.variantLabel,
      quantity: l.quantity,
      unitPrice: l.unitPrice,
      lineTotal: l.lineTotal,
    })),
    subtotal,
    discount,
    total,
    couponCode:
      snapshot.coupon.status === "applied" ? snapshot.coupon.code : undefined,
  };

  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(PLACE_ORDER_LOCK_KEY, request.idempotencyKey);
    window.sessionStorage.setItem(`${PLACE_ORDER_LOCK_KEY}:order`, order.id);
    const orders = readOrders();
    writeOrders([order, ...orders].slice(0, 20));
  }

  return {
    ok: true,
    source: "fixture",
    orderId: order.id,
    orderRef: order.orderRef,
    accessToken: order.accessToken,
    paymentStatus: order.paymentStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    total: order.total,
    message:
      request.draft.paymentMethodId === "online"
        ? "Fixture order recorded. Online payment was NOT processed in the browser — status is pending/unknown until a server confirms."
        : "Fixture order recorded with COD pending collection. This is not a live store order.",
  };
}

export function getOrderSecure(input: {
  orderRef: string;
  accessToken: string;
  email?: string;
}): OrderRecord | null {
  const orders = readOrders();
  const order = orders.find((o) => o.orderRef === input.orderRef.trim());
  if (!order) return null;
  if (!timingSafeEqual(order.accessToken, input.accessToken.trim())) return null;
  if (input.email) {
    if (!timingSafeEqual(order.email, input.email.trim().toLowerCase())) return null;
  }
  return order;
}

/**
 * Guest tracking — requires orderRef + email. Never returns another customer's order.
 */
export async function trackGuestOrder(
  request: TrackOrderRequest,
): Promise<TrackOrderResponse> {
  await new Promise((r) => setTimeout(r, 200));
  const ref = request.orderRef.trim();
  const email = request.email.trim().toLowerCase();
  if (!ref || !email) {
    return {
      ok: false,
      code: "not_found",
      message: "Enter both order reference and email.",
    };
  }

  const orders = readOrders();
  const order = orders.find(
    (o) =>
      timingSafeEqual(o.orderRef, ref) &&
      timingSafeEqual(o.email, email),
  );

  // Same generic message whether missing or mismatch — no user enumeration
  if (!order) {
    return {
      ok: false,
      code: "not_found",
      message:
        "No order matched that reference and email. Check your confirmation message, or contact support.",
    };
  }

  return { ok: true, order };
}

export function createEmptyDraft(): CheckoutDraft {
  return {
    mode: "guest",
    email: "",
    contactName: "",
    phone: "",
    authIntent: false,
    address: {
      name: "",
      phone: "",
      addressLine1: "",
      addressLine2: "",
      division: "Dhaka",
      district: "Dhaka",
      area: "Gulshan",
      postalCode: "",
    },
    shippingMethodId: "standard",
    paymentMethodId: "cod",
    notes: "",
    idempotencyKey: crypto.randomUUID(),
  };
}
