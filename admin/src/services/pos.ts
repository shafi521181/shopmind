import { apiClient, type ApiData } from "@/services/api-client";

export type PosRegister = {
  id: number;
  code: string;
  name: string;
  status?: string;
  warehouse_id?: number | null;
};

export type PosShift = {
  id: number;
  status: string;
  pos_register_id: number;
  opening_float_amount_minor?: number;
  counted_cash_amount_minor?: number | null;
  expected_cash_amount_minor?: number | null;
  cash_variance_amount_minor?: number | null;
  opened_at?: string | null;
  register?: PosRegister;
  sales?: unknown[];
};

export type PosCustomer = {
  id: number;
  name: string;
  email_masked: string | null;
  phone_masked: string | null;
};

export type PosCartLine = {
  id: number;
  product_variant_id: number;
  product_id?: number | null;
  sku: string;
  name_snapshot: string;
  product_name?: string;
  variant_label?: string | null;
  image_url?: string | null;
  quantity: number;
  unit_price_amount_minor: number;
  line_total_amount_minor: number;
  available?: number | null;
  sellable?: boolean;
};

export type PosCart = {
  id: number;
  cart_ref?: string;
  status: string;
  pos_shift_id?: number;
  pos_register_id?: number | null;
  currency_code?: string;
  customer: PosCustomer | null;
  coupon_code: string | null;
  manual_discount: { type: "fixed" | "percent"; value: number; reason: string | null } | null;
  subtotal_amount_minor: number;
  campaign_discount_amount_minor: number;
  coupon_discount_amount_minor: number;
  manual_discount_amount_minor: number;
  discount_amount_minor: number;
  tax_amount_minor: number;
  tax_rate_bps: number;
  shipping_amount_minor: number;
  total_amount_minor: number;
  item_count: number;
  lines: PosCartLine[];
  held_at?: string | null;
  hold_label?: string | null;
  warnings: string[];
  permissions: { manual_discount: boolean; max_manual_discount_bps: number };
};

export type PosProductCard = {
  id: number;
  name: string;
  brand: { id: number; name: string } | null;
  category: { id: number; name: string } | null;
  image_url: string | null;
  variant_count: number;
  has_variants: boolean;
  default_variant_id: number | null;
  sku: string | null;
  price_min_amount_minor: number;
  price_max_amount_minor: number;
  compare_at_amount_minor: number | null;
  available: number;
  in_stock: boolean;
};

export type PosVariantOption = {
  id: number;
  sku: string;
  barcode: string | null;
  name: string | null;
  label: string | null;
  price_amount_minor: number;
  compare_at_amount_minor: number | null;
  available: number;
  image_url: string | null;
  attributes: Array<{ attribute_id: number; name: string; value_key: string; label: string }>;
};

export type PosProductDetail = {
  id: number;
  name: string;
  brand: { id: number; name: string } | null;
  category: { id: number; name: string } | null;
  image_url: string | null;
  axes: Array<{
    attribute_id: number;
    code: string;
    name: string;
    options: Array<{ value_key: string; label: string }>;
  }>;
  variants: PosVariantOption[];
};

export type PosCatalogFilters = {
  categories: Array<{ id: number; name: string; parent_id: number | null }>;
  brands: Array<{ id: number; name: string }>;
};

export type PosPaymentMethod = {
  code: string;
  label: string;
  available: boolean;
  reason: string | null;
};

export type PosHeldCart = {
  id: number;
  cart_ref: string;
  hold_label: string | null;
  held_at: string | null;
  line_count: number;
  total_amount_minor: number;
  customer: string | null;
  cashier: string | null;
};

export type PosSale = {
  id: number;
  pos_sale_ref?: string;
  receipt_number?: string;
  order_id?: number;
  order?: { id: number; order_number: string } | null;
  total_amount_minor?: number;
  refunded_amount_minor?: number;
  payment_method?: string;
  amount_tendered_minor?: number;
  change_amount_minor?: number;
  currency_code?: string;
  pos_shift_id?: number;
  status?: string;
  sold_at?: string;
};

export type PosReceipt = {
  receipt_number: string;
  order_number?: string;
  sold_at: string;
  timezone?: string;
  store?: { name: string; address: string | null; phone: string | null };
  register_code?: string | null;
  register_name?: string | null;
  cashier_name?: string;
  customer_label?: string;
  lines: Array<{
    sku: string;
    name: string;
    variant_label?: string | null;
    qty: number;
    unit_price_amount_minor: number;
    line_total_amount_minor: number;
  }>;
  subtotal_amount_minor?: number;
  discounts?: Array<{ label: string; amount_minor: number }>;
  discount_amount_minor?: number;
  tax_amount_minor?: number;
  tax_rate_bps?: number;
  total_amount_minor: number;
  payment_method: string;
  payment_status?: string;
  amount_tendered_minor?: number;
  change_amount_minor?: number;
  currency_code?: string;
  returns?: Array<{ return_ref: string; type: string; refund_amount_minor: number; refund_method: string | null; processed_at: string | null }>;
  refunded_amount_minor?: number;
  sale_status?: string;
  paper_width_mm?: 58 | 80 | number;
  print_channel?: string;
  escpos_adapter?: boolean;
  printer_layout?: {
    paper_width_mm: number;
    chars_per_line: number;
    text: string;
    channel: string;
  };
};

export type PosHardwareCapabilityStatus =
  | "SOFTWARE_VERIFIED"
  | "SIMULATED_VERIFIED"
  | "PHYSICAL_VERIFIED"
  | "BLOCKED"
  | string;

export type PosHardwareReadiness = {
  physical_verified_claim: boolean;
  accuracy_status: string;
  device_models?: string;
  drivers?: string;
  browser_os_requirements?: string;
  secrets_note?: string;
  capabilities: Array<{
    code: string;
    label: string;
    status: PosHardwareCapabilityStatus;
    note: string;
    physical_verified?: boolean;
  }>;
  physical_acceptance_checklist?: string[];
  blockers?: string[];
};

export type PosReturnEligibility = {
  sale_id: number;
  total_amount_minor: number;
  refunded_amount_minor: number;
  refundable_remaining_minor: number;
  refund_method: string | null;
  lines: Array<{
    order_item_id: number;
    product_variant_id: number;
    sku: string;
    name: string;
    sold_quantity: number;
    returned_quantity: number;
    returnable_quantity: number;
    unit_price_amount_minor: number;
    unit_refund_amount_minor: number;
  }>;
};

export type Paginated<T> = {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

function qs(params?: Record<string, string | number | undefined | null>): string {
  if (!params) return "";
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "");
  const s = new URLSearchParams(entries.map(([k, v]) => [k, String(v)])).toString();
  return s ? `?${s}` : "";
}

export async function listRegisters() {
  return apiClient<ApiData<PosRegister[]>>({ path: "/staff/pos/registers" });
}

export async function createRegister(body: Record<string, unknown>) {
  return apiClient<ApiData<PosRegister>>({ path: "/staff/pos/registers", method: "POST", body });
}

export async function listShifts(params?: Record<string, string>) {
  return apiClient<ApiData<PosShift[]>>({ path: `/staff/pos/shifts${qs(params)}` });
}

export async function openShift(registerId: number | string, openingFloatMinor = 0) {
  return apiClient<ApiData<PosShift>>({
    path: `/staff/pos/registers/${registerId}/shifts`,
    method: "POST",
    body: { opening_float_amount_minor: openingFloatMinor },
  });
}

export async function getShift(id: number | string) {
  return apiClient<ApiData<PosShift>>({ path: `/staff/pos/shifts/${id}` });
}

export async function closeShift(id: number | string, countedCashMinor: number, notes?: string) {
  return apiClient<ApiData<PosShift>>({
    path: `/staff/pos/shifts/${id}/close`,
    method: "POST",
    body: { counted_cash_amount_minor: countedCashMinor, notes },
  });
}

export async function searchPosProducts(
  shiftId: number,
  params: { q?: string; category_id?: number | null; brand_id?: number | null; page?: number; per_page?: number },
  signal?: AbortSignal,
) {
  return apiClient<ApiData<Paginated<PosProductCard>>>({
    path: `/staff/pos/shifts/${shiftId}/products${qs(params)}`,
    signal,
  });
}

export async function getPosProduct(shiftId: number, productId: number) {
  return apiClient<ApiData<PosProductDetail>>({ path: `/staff/pos/shifts/${shiftId}/products/${productId}` });
}

export async function getCatalogFilters() {
  return apiClient<ApiData<PosCatalogFilters>>({ path: "/staff/pos/catalog-filters" });
}

export async function getPaymentMethods() {
  return apiClient<ApiData<PosPaymentMethod[]>>({ path: "/staff/pos/payment-methods" });
}

export async function searchPosCustomers(q: string) {
  return apiClient<ApiData<PosCustomer[]>>({ path: `/staff/pos/customers${qs({ q })}` });
}

export async function openCart(shiftId: number | string) {
  return apiClient<ApiData<PosCart>>({ path: `/staff/pos/shifts/${shiftId}/carts`, method: "POST", body: {} });
}

export async function lookupSku(shiftId: number | string, code: string) {
  return apiClient<
    ApiData<{
      variant: { id: number; product_id: number; sku: string; barcode: string | null; price_amount_minor: number };
      product_name: string | null;
      variant_label: string | null;
      available: number;
      sellable: boolean;
    }>
  >({ path: `/staff/pos/shifts/${shiftId}/lookup${qs({ code })}` });
}

export async function getCart(id: number | string) {
  return apiClient<ApiData<PosCart>>({ path: `/staff/pos/carts/${id}` });
}

export async function addCartLine(cartId: number | string, code: string, quantity: number) {
  return apiClient<ApiData<PosCart>>({ path: `/staff/pos/carts/${cartId}/lines`, method: "POST", body: { code, quantity } });
}

export async function addCartVariant(cartId: number | string, variantId: number, quantity = 1) {
  return apiClient<ApiData<PosCart>>({
    path: `/staff/pos/carts/${cartId}/lines`,
    method: "POST",
    body: { product_variant_id: variantId, quantity },
  });
}

export async function updateCartLine(cartId: number, lineId: number, quantity: number) {
  return apiClient<ApiData<PosCart>>({ path: `/staff/pos/carts/${cartId}/lines/${lineId}`, method: "PATCH", body: { quantity } });
}

export async function removeCartLine(cartId: number, lineId: number) {
  return apiClient<ApiData<PosCart>>({ path: `/staff/pos/carts/${cartId}/lines/${lineId}`, method: "DELETE" });
}

export async function clearCart(cartId: number) {
  return apiClient<ApiData<PosCart>>({ path: `/staff/pos/carts/${cartId}/lines`, method: "DELETE" });
}

export async function setCartCustomer(cartId: number, customerId: number | null) {
  return apiClient<ApiData<PosCart>>({
    path: `/staff/pos/carts/${cartId}/customer`,
    method: "PUT",
    body: { customer_user_id: customerId },
  });
}

export async function applyCartCoupon(cartId: number, code: string) {
  return apiClient<ApiData<PosCart>>({ path: `/staff/pos/carts/${cartId}/coupon`, method: "POST", body: { code } });
}

export async function removeCartCoupon(cartId: number) {
  return apiClient<ApiData<PosCart>>({ path: `/staff/pos/carts/${cartId}/coupon`, method: "DELETE" });
}

export async function applyManualDiscount(cartId: number, body: { type: "fixed" | "percent"; value: number; reason: string }) {
  return apiClient<ApiData<PosCart>>({ path: `/staff/pos/carts/${cartId}/manual-discount`, method: "POST", body });
}

export async function removeManualDiscount(cartId: number) {
  return apiClient<ApiData<PosCart>>({ path: `/staff/pos/carts/${cartId}/manual-discount`, method: "DELETE" });
}

export async function holdCart(cartId: number, label?: string) {
  return apiClient<ApiData<PosCart>>({ path: `/staff/pos/carts/${cartId}/hold`, method: "POST", body: { label } });
}

export async function resumeCart(cartId: number, shiftId: number) {
  return apiClient<ApiData<PosCart>>({
    path: `/staff/pos/carts/${cartId}/resume`,
    method: "POST",
    body: { pos_shift_id: shiftId },
  });
}

export async function voidCart(cartId: number) {
  return apiClient<ApiData<PosCart>>({ path: `/staff/pos/carts/${cartId}`, method: "DELETE" });
}

export async function listHeldCarts(registerId: number) {
  return apiClient<ApiData<PosHeldCart[]>>({ path: `/staff/pos/registers/${registerId}/held-carts` });
}

export async function checkoutCart(
  cartId: number | string,
  body: {
    payment_method: string;
    amount_tendered_minor?: number;
    idempotency_key?: string;
    expected_total_amount_minor?: number;
  },
) {
  return apiClient<ApiData<PosSale>>({ path: `/staff/pos/carts/${cartId}/checkout`, method: "POST", body });
}

export async function listSales(params?: Record<string, string>) {
  return apiClient<ApiData<PosSale[]>>({ path: `/staff/pos/sales${qs(params)}` });
}

export async function getSale(id: number | string) {
  return apiClient<ApiData<PosSale>>({ path: `/staff/pos/sales/${id}` });
}

export async function getReceipt(id: number | string) {
  return apiClient<ApiData<{ receipt_number: string; payload: PosReceipt }>>({ path: `/staff/pos/sales/${id}/receipt` });
}

export async function getReturnEligibility(id: number | string) {
  return apiClient<ApiData<PosReturnEligibility>>({ path: `/staff/pos/sales/${id}/return-eligibility` });
}

export async function processReturn(saleId: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<{ id: number; return_ref: string; refund_amount_minor: number }>>({
    path: `/staff/pos/sales/${saleId}/returns`,
    method: "POST",
    body,
  });
}
