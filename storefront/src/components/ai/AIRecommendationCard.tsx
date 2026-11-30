import { ProductCard, type ProductCardProps } from "@/components/commerce/ProductCard";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";

export function AIRecommendationCard({
  rationale,
  className,
  ...cardProps
}: ProductCardProps & {
  rationale?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center gap-2">
        <Badge variant="ai">AI pick</Badge>
        {rationale ? (
          <p className="text-[length:var(--text-label-md)] text-gray line-clamp-2">{rationale}</p>
        ) : null}
      </div>
      <ProductCard {...cardProps} />
    </div>
  );
}
