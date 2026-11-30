/** Display-currency helpers. Checkout/settlement remain BDT — never trust client rates for payment. */

export type DisplayCurrency = "BDT" | "USD" | "EUR" | "GBP";

export type FxRateRow = {
  base_currency: string;
  quote_currency: string;
  rate: string | null;
  source?: string | null;
  is_mock?: boolean;
  fresh: boolean;
  effective_at?: string | null;
  expires_at?: string | null;
  fraction_digits?: number;
  fallback_note?: string | null;
};

export type FxCatalog = {
  enabled: boolean;
  settlement_currency: string;
  display_currencies: string[];
  display_only: boolean;
  client_rates_trusted: boolean;
  rounding: string;
  accuracy_status: string;
  provider: string;
  rates: FxRateRow[];
  note?: string;
};

export const FX_PREF_KEY = "shopmind.display_currency";

export function isDisplayCurrency(value: string): value is DisplayCurrency {
  return ["BDT", "USD", "EUR", "GBP"].includes(value);
}

export function readStoredCurrency(fallback: DisplayCurrency = "BDT"): DisplayCurrency {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(FX_PREF_KEY);
    if (raw && isDisplayCurrency(raw)) return raw;
  } catch {
    /* ignore */
  }
  return fallback;
}

export function storeCurrency(code: DisplayCurrency): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FX_PREF_KEY, code);
  } catch {
    /* ignore */
  }
}

/** Half-up convert minor→minor using a decimal rate string (quote per 1 base). */
export function convertMinorHalfUp(amountMinor: number, rate: string): number {
  if (!Number.isFinite(amountMinor) || amountMinor < 0) return 0;
  if (rate === "1" || rate === "1.0" || rate === "1.00") return Math.trunc(amountMinor);

  const cleaned = rate.trim();
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return Math.trunc(amountMinor);

  const [whole, frac = ""] = cleaned.split(".");
  const fracPadded = `${frac}000000000000`.slice(0, 12);
  const rateScaled = BigInt(`${whole}${fracPadded}`.replace(/^0+(?=\d)/, "") || "0");
  const scale = 10n ** 12n;
  const product = BigInt(Math.trunc(amountMinor)) * rateScaled;
  const rounded = (product + scale / 2n) / scale;
  return Number(rounded);
}

export function minorToMajor(minor: number, fractionDigits = 2): number {
  return minor / 10 ** fractionDigits;
}

export function majorToMinor(major: number, fractionDigits = 2): number {
  return Math.round(major * 10 ** fractionDigits);
}

export function findRate(catalog: FxCatalog | null, quote: string): FxRateRow | null {
  if (!catalog) return null;
  return catalog.rates.find((r) => r.quote_currency === quote) ?? null;
}
