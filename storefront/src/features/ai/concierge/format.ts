import { env } from "@/config/env";

const KNOWN_STOCK = new Set(["in_stock", "low_stock", "out_of_stock"]);

export function catalogImageUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.pathname.startsWith("/storage/")) {
      return `${env.apiOrigin}${parsed.pathname}`;
    }
  } catch {
    return url;
  }
  return url;
}

export function formatMinor(amount: number | null, currency = "BDT"): string | null {
  if (amount === null || !Number.isFinite(amount)) return null;
  const major = amount / 100;
  if (currency === "BDT") {
    return `৳${major.toLocaleString("en-BD", {
      minimumFractionDigits: Number.isInteger(major) ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return `${currency} ${major.toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
}

export function stockLabel(status: string | null): string {
  if (status === "in_stock") return "In stock";
  if (status === "low_stock") return "Low stock";
  if (status === "out_of_stock") return "Out of stock";
  if (status && KNOWN_STOCK.has(status)) return status;
  return "Stock status unavailable";
}

export function canAddVariant(status: string | null): boolean {
  return status === "in_stock" || status === "low_stock";
}
