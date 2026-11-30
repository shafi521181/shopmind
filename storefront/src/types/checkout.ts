import type { Money } from "@/types/commerce";
import type { AvailabilityStatus } from "@/types/catalog";

export type CartLineIssue =
  | "unavailable"
  | "price_changed"
  | "reservation_expired"
  | "missing_product";

export type CartLineDetail = {
  id: string;
  productId: string;
  variantId: string;
  quantity: number;
  title: string;
  slug: string;
  variantLabel: string;
  sku: string;
  imageUrl: string;
  imageAlt: string;
  unitPrice: Money;
  lineTotal: Money;
  availability: AvailabilityStatus;
  issues: CartLineIssue[];
  /** Variant options allowed for in-cart change */
  variantOptions: { id: string; label: string; availability: AvailabilityStatus }[];
};

export type CouponState =
  | { status: "none" }
  | { status: "applied"; code: string; label: string; discount: Money }
  | { status: "invalid"; code: string; message: string };

export type CartSnapshot = {
  source: "fixture" | "api";
  currency: string;
  lines: CartLineDetail[];
  unavailableLineIds: string[];
  subtotal: Money;
  discount: Money;
  shippingEstimate: Money | null;
  shippingEstimateNote?: string;
  total: Money;
  coupon: CouponState;
  warnings: string[];
  checkoutAllowed: boolean;
};

export type CheckoutMode = "guest" | "authenticated";

export type BdAddress = {
  name: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  division: string;
  district: string;
  area: string;
  postalCode?: string;
};

export type ShippingMethodId = "standard" | "express" | "pickup_point";

export type ShippingMethod = {
  id: ShippingMethodId;
  label: string;
  description: string;
  fee: Money;
  etaLabel: string;
};

export type PaymentMethodId = "cod" | "online";

export type PaymentMethodOption = {
  id: PaymentMethodId;
  label: string;
  description: string;
};

/** Payment outcome — never declare success from browser alone */
export type PaymentStatus =
  | "not_required"
  | "pending"
  | "unknown"
  | "cod_pending"
  | "failed"
  | "paid"
  | "refunded"
  | "partially_paid";

export type FulfillmentStatus =
  | "unconfirmed"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type CheckoutDraft = {
  mode: CheckoutMode;
  email: string;
  contactName: string;
  phone: string;
  /** When signed-in path is selected but no real auth yet */
  authIntent: boolean;
  address: BdAddress;
  shippingMethodId: ShippingMethodId;
  paymentMethodId: PaymentMethodId;
  notes?: string;
  /** Client idempotency key for place-order */
  idempotencyKey: string;
};

export type PlaceOrderRequest = {
  draft: CheckoutDraft;
  cartLines: { id: string; productId: string; variantId: string; quantity: number }[];
  couponCode?: string;
  idempotencyKey: string;
  /** Simulated reservation token age for expired-stock demos */
  reservationExpired?: boolean;
};

export type PlaceOrderResponse =
  | {
      ok: true;
      source: "fixture" | "api";
      orderId: string;
      orderRef: string;
      /** Opaque token required to view confirmation / track securely */
      accessToken: string;
      paymentStatus: PaymentStatus;
      fulfillmentStatus: FulfillmentStatus;
      total: Money;
      message: string;
    }
  | {
      ok: false;
      source: "fixture" | "api";
      code:
        | "empty_cart"
        | "validation"
        | "unavailable"
        | "reservation_expired"
        | "price_changed"
        | "duplicate"
        | "failed";
      message: string;
      fieldErrors?: Record<string, string>;
    };

export type OrderLine = {
  title: string;
  variantLabel: string;
  quantity: number;
  unitPrice: Money;
  lineTotal: Money;
};

export type OrderRecord = {
  source: "fixture" | "api";
  id: string;
  orderRef: string;
  accessToken: string;
  email: string;
  createdAt: string;
  mode: CheckoutMode;
  paymentMethodId: PaymentMethodId;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  shippingMethodId: ShippingMethodId;
  shippingFee: Money;
  address: BdAddress;
  lines: OrderLine[];
  subtotal: Money;
  discount: Money;
  total: Money;
  couponCode?: string;
};

export type TrackOrderRequest = {
  orderRef: string;
  email: string;
};

export type TrackOrderResponse =
  | { ok: true; order: OrderRecord }
  | { ok: false; code: "not_found" | "unavailable"; message: string };
