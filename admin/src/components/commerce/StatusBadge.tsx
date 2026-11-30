import { Badge } from "@/components/ui/Badge";

const SUCCESS = new Set([
  "published",
  "active",
  "paid",
  "shipped",
  "delivered",
  "completed",
  "approved",
  "posted",
  "received",
  "restock",
]);
const WARN = new Set([
  "draft",
  "pending",
  "pending_approval",
  "authorized",
  "allocated",
  "picking",
  "packed",
  "submitted",
  "in_transit",
  "open",
  "partial",
  "partially_returned",
  "held",
]);
const DANGER = new Set([
  "archived",
  "inactive",
  "cancelled",
  "canceled",
  "failed",
  "rejected",
  "exception",
  "dispose",
  "discontinued",
]);

export function StatusBadge({ status }: { status?: string | null }) {
  const value = (status ?? "unknown").toLowerCase();
  let tone: "neutral" | "violet" | "success" | "danger" | "warn" = "violet";
  if (SUCCESS.has(value)) tone = "success";
  else if (WARN.has(value)) tone = "warn";
  else if (DANGER.has(value)) tone = "danger";
  return <Badge tone={tone}>{(status ?? "unknown").replace(/_/g, " ")}</Badge>;
}
