import { apiClient, type ApiData } from "@/lib/api-client";
import type { FxCatalog } from "@/lib/fx";

export function liveFxCurrencies(options?: { signal?: AbortSignal }) {
  return apiClient<ApiData<FxCatalog>>({
    path: "/fx/currencies",
    signal: options?.signal,
  });
}

export function liveFxConvert(input: {
  amount_minor: number;
  to: string;
  from?: string;
  signal?: AbortSignal;
}) {
  const qs = new URLSearchParams({
    amount_minor: String(input.amount_minor),
    to: input.to,
  });
  if (input.from) qs.set("from", input.from);

  return apiClient<
    ApiData<{
      input: { amount_minor: number; currency: string };
      output: {
        amount_minor: number;
        currency: string;
        converted: boolean;
        fallback: boolean;
        estimated: boolean;
        rate: string | null;
      };
      settlement_currency: string;
      display_only: boolean;
      note: string;
      accuracy_status: string;
    }>
  >({
    path: `/fx/convert?${qs.toString()}`,
    signal: input.signal,
  });
}
