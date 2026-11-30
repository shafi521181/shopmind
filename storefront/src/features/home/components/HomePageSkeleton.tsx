import { Skeleton } from "@/components/ui/Skeleton";

export function HomePageSkeleton() {
  return (
    <div className="space-y-8 py-4" aria-busy="true" aria-label="Loading homepage">
      <div className="container-shop">
        <Skeleton className="mb-4 h-10 w-full rounded-xl" />
        <Skeleton className="h-[420px] w-full rounded-2xl md:h-[560px] lg:h-[640px]" />
      </div>
      <div className="container-shop grid auto-rows-[200px] gap-4 md:grid-cols-4">
        <Skeleton className="rounded-2xl md:col-span-2 md:row-span-2 md:h-80" />
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
      <div className="container-shop grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  );
}
