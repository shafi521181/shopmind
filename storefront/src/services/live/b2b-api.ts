import { apiClient, type ApiData } from "@/lib/api-client";

export type B2bStatus = {
  eligible: boolean;
  company: { id: number; name: string; status: string } | null;
};

export type B2bPriceQuote = {
  product_variant_id: number;
  quantity: number;
  catalog_unit_price_amount_minor: number;
  unit_price_amount_minor: number;
  pricing_source: string;
  currency_code: string;
  company_id: number | null;
};

export async function liveB2bStatus() {
  return apiClient<ApiData<B2bStatus>>({
    path: "/me/b2b/status",
    cache: "no-store",
  });
}

export async function liveB2bPriceQuote(productVariantId: number, quantity = 1) {
  return apiClient<ApiData<B2bPriceQuote>>({
    path: "/me/b2b/pricing/quote",
    method: "POST",
    csrf: true,
    body: {
      product_variant_id: productVariantId,
      quantity,
    },
    cache: "no-store",
  });
}
