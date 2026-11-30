/** Stat / KPI card — truthful metrics only; never invent trends. */
export function KpiCard({
  label,
  value,
  hint,
  source,
  trend,
  period,
}: {
  label: string;
  value: string;
  hint?: string;
  source?: string;
  /** Optional verified trend text, e.g. "+4.2%" — never invent metrics */
  trend?: string;
  /** Optional period label e.g. "Loaded view" / "Live API" */
  period?: string;
}) {
  const trendPositive = trend?.trim().startsWith("+");
  const trendNegative = trend?.trim().startsWith("-");

  return (
    <article className="surface-panel flex flex-col gap-2 p-4 md:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted">{label}</p>
        {period ? <p className="text-[10px] font-medium uppercase tracking-wide text-muted">{period}</p> : null}
      </div>
      <div className="flex items-end justify-between gap-2">
        <p className="text-2xl font-bold tabular-nums tracking-tight text-[var(--color-text-primary)]">
          {value}
        </p>
        {trend ? (
          <span
            className={`rounded-[var(--radius-pill)] px-2 py-0.5 text-[11px] font-semibold ${
              trendPositive
                ? "bg-[var(--color-success-soft)] text-[var(--color-success)]"
                : trendNegative
                  ? "bg-[var(--color-danger-soft)] text-[var(--color-danger)]"
                  : "bg-[var(--color-surface-low)] text-muted"
            }`}
          >
            {trend}
          </span>
        ) : null}
      </div>
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
      {source ? (
        <p className="mt-auto pt-1 text-[11px] leading-snug text-[var(--color-outline)]">
          Source: {source}
        </p>
      ) : null}
    </article>
  );
}

export function StatCard(props: Parameters<typeof KpiCard>[0]) {
  return <KpiCard {...props} />;
}
