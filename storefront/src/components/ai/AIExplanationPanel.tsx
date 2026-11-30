import { AIComparisonSummary, type AIPanelState } from "./AIComparisonSummary";

export function AIExplanationPanel({
  state = "ready",
  title = "Why this recommendation",
  explanation,
  onRetry,
  onEscalate,
  className,
}: {
  state?: AIPanelState;
  title?: string;
  explanation?: string;
  onRetry?: () => void;
  onEscalate?: () => void;
  className?: string;
}) {
  return (
    <AIComparisonSummary
      state={state}
      title={title}
      summary={explanation}
      onRetry={onRetry}
      onEscalate={onEscalate}
      className={className}
    />
  );
}
