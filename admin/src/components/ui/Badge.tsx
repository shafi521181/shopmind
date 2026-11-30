export function Badge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "violet" | "success" | "danger" | "warn";
}) {
  const map = {
    neutral: "bg-[var(--color-surface-container)] text-[var(--color-charcoal)]",
    violet: "bg-[var(--color-soft-violet)] text-[var(--color-ai-violet)]",
    success: "bg-[var(--color-success-soft)] text-[var(--color-success)]",
    danger: "bg-[var(--color-error-soft)] text-[var(--color-error)]",
    warn: "bg-[var(--color-warn-soft)] text-[var(--color-warn)]",
  } as const;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] px-2.5 py-1 text-xs font-semibold capitalize ${map[tone]}`}
    >
      <span className="status-dot" aria-hidden />
      {children}
    </span>
  );
}
