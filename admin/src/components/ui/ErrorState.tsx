import { Button } from "@/components/ui/Button";

export function ErrorState({
  title = "Something went wrong",
  description,
  retryLabel = "Retry",
  onRetry,
}: {
  title?: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="flex flex-col items-start gap-2 rounded-[var(--radius-lg)] border border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] px-5 py-6"
      role="alert"
    >
      <h3 className="text-base font-semibold text-[var(--color-danger)]">{title}</h3>
      {description ? <p className="max-w-lg text-sm text-[var(--color-text-secondary)]">{description}</p> : null}
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
