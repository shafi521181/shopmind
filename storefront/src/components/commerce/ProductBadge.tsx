import { Badge } from "@/components/ui/Badge";

export function ProductBadge({ label }: { label: string }) {
  const lower = label.toLowerCase();
  const variant =
    lower.includes("sale") || lower.includes("deal")
      ? "promo"
      : lower.includes("ai")
        ? "ai"
        : "neutral";

  return <Badge variant={variant}>{label}</Badge>;
}
