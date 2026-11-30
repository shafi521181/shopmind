import { cn } from "@/lib/cn";
import { getProgressPercent } from "@/lib/pagination-utils";

export function PaginationProgress({
  displayed,
  total,
  noun,
  className,
}: {
  displayed: number;
  total: number;
  noun: string;
  className?: string;
}) {
  const percent = getProgressPercent(displayed, total);
  return (
    <div className={cn("flex w-full max-w-xs flex-col items-center gap-2", className)}>
      <p className="text-center font-body-md text-body-md text-on-surface-variant" aria-live="polite" aria-atomic="true">
        Showing <strong className="text-on-surface">{displayed}</strong> of {total} {noun}
      </p>
      <div
        role="progressbar"
        aria-label={`${displayed} of ${total} ${noun} shown`}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={displayed}
        className="h-1 w-full overflow-hidden rounded-full bg-surface-container-highest"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${percent}%` }}
          data-testid="pagination-progress-fill"
        />
      </div>
    </div>
  );
}
