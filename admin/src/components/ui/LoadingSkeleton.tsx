export function LoadingSkeleton({
  rows = 4,
  className = "",
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={`space-y-3 ${className}`} role="status" aria-live="polite" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-10 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-surface-low)]"
        />
      ))}
      <span className="sr-only">Loading content</span>
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="surface-panel overflow-hidden p-4" role="status" aria-label="Loading table">
      <div className="mb-4 h-8 w-48 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-surface-low)]" />
      <LoadingSkeleton rows={rows} />
    </div>
  );
}
