import { cn } from "@/lib/cn";

export function ProductRating({
  rating,
  reviewCount,
  className,
}: {
  rating: number;
  reviewCount?: number;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(5, rating));
  return (
    <div className={cn("flex items-center gap-1.5 text-[length:var(--text-label-md)]", className)}>
      <span className="font-semibold text-charcoal" aria-label={`${clamped} out of 5 stars`}>
        ★ {clamped.toFixed(1)}
      </span>
      {typeof reviewCount === "number" ? (
        <span className="text-gray">({reviewCount})</span>
      ) : null}
    </div>
  );
}
