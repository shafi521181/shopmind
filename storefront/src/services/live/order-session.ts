const LAST_ORDER_KEY = "shopmind.last_order";

export type PlacedOrder = {
  order_number: string;
  guest_access_token?: string | null;
  status?: string;
  payment_status?: string;
  payment_method_code?: string;
  shipping_method_code?: string;
  coupon_code?: string | null;
  currency_code?: string;
  placed_at?: string | null;
  guest_email?: string | null;
  shipping_address?: {
    name?: string;
    phone?: string;
    line1?: string;
    line2?: string;
    area?: string;
    district?: string;
    division?: string;
    postal_code?: string;
  } | null;
  totals?: {
    subtotal_amount_minor?: number;
    discount_amount_minor?: number;
    shipping_amount_minor?: number;
    tax_amount_minor?: number;
    total_amount_minor?: number;
  };
  items?: Array<{
    id?: number;
    product_variant_id?: number;
    sku?: string;
    name?: string;
    quantity?: number;
    unit_price_amount_minor?: number;
    line_total_amount_minor?: number;
  }>;
};

export function rememberPlacedOrder(order: PlacedOrder): void {
  sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order));
}

export function readPlacedOrder(): PlacedOrder | null {
  try {
    const raw = sessionStorage.getItem(LAST_ORDER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlacedOrder;
    if (!parsed?.order_number) return null;
    return parsed;
  } catch {
    return null;
  }
}
