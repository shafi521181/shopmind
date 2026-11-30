/** Display BDT major units from integer minor amounts — never invent prices. */
export function formatMinor(
  amountMinor: number | null | undefined,
  currency = "BDT",
): string {
  if (amountMinor == null || Number.isNaN(amountMinor)) return "—";
  const major = amountMinor / 100;
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(major);
}

export function formatCount(n: number | null | undefined): string {
  if (n == null) return "—";
  return new Intl.NumberFormat("en-BD").format(n);
}
