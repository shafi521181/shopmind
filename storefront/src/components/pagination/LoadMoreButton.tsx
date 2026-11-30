import { cn } from "@/lib/cn";

export function LoadMoreButton({
  label,
  loading,
  onClick,
  className,
}: {
  label: string;
  loading: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      aria-busy={loading}
      className={cn(
        "rounded-full bg-on-surface px-8 py-3 font-label-lg text-label-lg font-semibold text-surface-container-lowest shadow-md transition-colors hover:bg-primary disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none",
        className,
      )}
    >
      {loading ? "Loading…" : label}
    </button>
  );
}
