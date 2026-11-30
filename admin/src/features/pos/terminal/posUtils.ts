import { ApiError } from "@/services/api-client";

/** Parse a BDT amount typed by a cashier ("1,250.50") into integer minor units. */
export function parseBdtToMinor(input: string): number | null {
  const cleaned = input.replace(/[,\s৳]/g, "").replace(/^BDT/i, "");
  if (cleaned === "") return null;
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const [whole, frac = ""] = cleaned.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

export function minorToBdtInput(minor: number): string {
  const whole = Math.floor(minor / 100);
  const frac = minor % 100;
  return frac === 0 ? String(whole) : `${whole}.${String(frac).padStart(2, "0")}`;
}

/** Quick tender suggestions: exact, then the next round notes above the total. */
export function tenderSuggestions(totalMinor: number): number[] {
  if (totalMinor <= 0) return [];
  const out = new Set<number>([totalMinor]);
  for (const step of [10000, 50000, 100000]) {
    const rounded = Math.ceil(totalMinor / step) * step;
    if (rounded > totalMinor) out.add(rounded);
  }
  return [...out].sort((a, b) => a - b).slice(0, 4);
}

export function newIdempotencyKey(cartId: number): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `pos-${cartId}-${rand}`;
}

export function apiErrorCode(err: unknown): string | undefined {
  if (err instanceof ApiError) {
    const payload = err.payload as { code?: string } | undefined;
    return payload?.code;
  }
  return undefined;
}

export function apiErrorText(err: unknown, fallback = "Request failed"): string {
  if (err instanceof ApiError) {
    const payload = err.payload as { message?: string; errors?: Record<string, string[]> } | undefined;
    if (err.status === 403) return payload?.message ?? "You do not have permission for this action.";
    const first = payload?.errors ? Object.values(payload.errors)[0]?.[0] : undefined;
    return payload?.message ?? first ?? err.message ?? fallback;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

export function priceRange(min: number, max: number, fmt: (n: number) => string): string {
  return min === max ? fmt(min) : `${fmt(min)} – ${fmt(max)}`;
}
