export type MoneyInput = {
  amount: number;
  currency?: string;
  locale?: string;
  /** When true, show more fraction digits for non-BDT estimated amounts. */
  estimated?: boolean;
};

const FRACTION: Record<string, number> = {
  BDT: 0,
  USD: 2,
  EUR: 2,
  GBP: 2,
};

/**
 * Display-only formatter. Never invent live prices — pass API values.
 * Supports EN (en-BD) and Bangla (bn-BD) numeral/grouping conventions.
 */
export function formatMoney({
  amount,
  currency = "BDT",
  locale = "en-BD",
  estimated = false,
}: MoneyInput): string {
  const code = currency.toUpperCase();
  const fraction = estimated ? (FRACTION[code] ?? 2) : (FRACTION[code] ?? 0);

  if (code === "BDT") {
    const formatted = new Intl.NumberFormat(locale, {
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    }).format(Math.round(amount));
    return `৳${formatted}`;
  }

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: code,
    maximumFractionDigits: fraction,
    minimumFractionDigits: Math.min(2, fraction),
  }).format(amount);
}

export function localeToMoneyLocale(locale: "en" | "bn"): string {
  return locale === "bn" ? "bn-BD" : "en-BD";
}
