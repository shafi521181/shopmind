export const CHECKOUT_DRAFT_KEY = "shopmind.checkout.draft.v1";
export const SAVED_FOR_LATER_KEY = "shopmind.cart.saved.v1";
export const ORDERS_STORAGE_KEY = "shopmind.orders.fixture.v1";
export const PLACE_ORDER_LOCK_KEY = "shopmind.checkout.lock.v1";

/** Fixture coupons only — not live promotions */
export const FIXTURE_COUPONS: Record<
  string,
  { label: string; type: "fixed" | "percent"; value: number }
> = {
  WELCOME100: { label: "Welcome ৳100 off (fixture)", type: "fixed", value: 100 },
  SAVE10: { label: "10% off subtotal (fixture)", type: "percent", value: 10 },
};
