import { cn } from "@/lib/cn";

const labels = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
  unknown: "Availability TBD",
} as const;

export function ProductAvailability({
  status = "unknown",
  label,
  className,
}: {
  status?: keyof typeof labels;
  label?: string;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "text-[length:var(--text-label-md)] font-medium",
        status === "in_stock" && "text-success",
        status === "low_stock" && "text-promo-ink",
        status === "out_of_stock" && "text-error",
        status === "unknown" && "text-gray",
        className,
      )}
    >
      {label ?? labels[status]}
    </p>
  );
}
