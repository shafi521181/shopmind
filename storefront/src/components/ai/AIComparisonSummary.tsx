import { cn } from "@/lib/cn";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";

export type AIPanelState = "ready" | "loading" | "unavailable" | "error" | "escalate";

export function AIComparisonSummary({
  state = "ready",
  title = "AI comparison summary",
  summary,
  bullets,
  onRetry,
  onEscalate,
  className,
}: {
  state?: AIPanelState;
  title?: string;
  summary?: string;
  bullets?: string[];
  onRetry?: () => void;
  onEscalate?: () => void;
  className?: string;
}) {
  if (state === "loading") {
    return (
      <div className={cn("space-y-3 rounded-2xl bg-soft-violet/50 p-5", className)}>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    );
  }

  if (state === "unavailable") {
    return (
      <ErrorState
        className={className}
        title="AI comparison unavailable"
        description="You can still compare products using the table. Classic shopping is unaffected."
        action={onRetry ? <Button variant="outline" onClick={onRetry}>Try again</Button> : undefined}
      />
    );
  }

  if (state === "error") {
    return (
      <ErrorState
        className={className}
        title="Couldn’t generate summary"
        description="AI assistance failed. Product facts below remain your source of truth when provided by catalog data."
        action={onRetry ? <Button variant="outline" onClick={onRetry}>Retry</Button> : undefined}
      />
    );
  }

  if (state === "escalate") {
    return (
      <ErrorState
        className={className}
        title="Need a human specialist?"
        description="AI reached its limit for this comparison. Contact support for guided help."
        action={
          onEscalate ? (
            <Button variant="secondary" onClick={onEscalate}>
              Talk to support
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <section
      className={cn(
        "rounded-2xl border border-ai-violet/20 bg-soft-violet/40 p-5",
        className,
      )}
    >
      <p className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-wide text-ai-violet">
        ShopMind AI
      </p>
      <h3 className="mt-1 text-[length:var(--text-headline-sm)] font-semibold">{title}</h3>
      {summary ? <p className="mt-3 text-[length:var(--text-body-md)] text-charcoal">{summary}</p> : null}
      {bullets?.length ? (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-[length:var(--text-body-md)] text-gray">
          {bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      ) : null}
      <p className="mt-4 text-[length:var(--text-label-md)] text-outline">
        Assistance only — verify price, stock, and warranty from product data before purchase.
      </p>
    </section>
  );
}
