import { Skeleton } from "@/components/ui/Skeleton";

/** Placeholder cards while a page replaces or extends a listing grid. */
export function PaginationSkeletonGrid({ count, className }: { count: number; className: string }) {
  if (count <= 0) return null;
  return (
    <div className={className} aria-hidden data-testid="pagination-skeleton">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="aspect-[4/5] w-full rounded-xl" />
      ))}
    </div>
  );
}
