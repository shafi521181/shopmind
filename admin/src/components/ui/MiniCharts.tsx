import { useState } from "react";

export type TrendPoint = {
  label: string;
  value: number;
  formattedValue: string;
  secondaryLabel?: string;
};

export function DailyTrendChart({
  title,
  subtitle,
  points,
  emptyMessage = "No activity recorded in this period.",
}: {
  title: string;
  subtitle?: string;
  points: TrendPoint[];
  emptyMessage?: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const max = Math.max(...points.map((p) => p.value), 0);

  return (
    <section className="surface-panel p-4 md:p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">{title}</h3>
          {subtitle ? <p className="text-xs text-muted">{subtitle}</p> : null}
        </div>
        {hovered != null && points[hovered] ? (
          <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-low)] px-2.5 py-1 text-xs">
            <span className="font-semibold">{points[hovered].label}:</span>{" "}
            <span className="tabular-nums">{points[hovered].formattedValue}</span>
            {points[hovered].secondaryLabel ? (
              <span className="ml-2 text-muted">({points[hovered].secondaryLabel})</span>
            ) : null}
          </div>
        ) : null}
      </div>

      {points.length === 0 || max === 0 ? (
        <div className="flex h-44 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-low)] text-xs text-muted">
          {emptyMessage}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="flex h-44 min-w-[360px] items-end gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-surface-low)] px-3 pb-6 pt-4">
            {points.map((p, idx) => {
              const pct = Math.max(4, Math.round((p.value / max) * 100));
              const isActive = hovered === idx;
              return (
                <div
                  key={p.label}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end"
                  onMouseEnter={() => setHovered(idx)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <div
                    role="img"
                    aria-label={`${p.label}: ${p.formattedValue}`}
                    style={{ height: `${pct}%` }}
                    className={`w-full max-w-[28px] rounded-t-[4px] transition-all ${
                      isActive ? "bg-[var(--color-primary)]" : "bg-[var(--color-primary)]/75"
                    }`}
                  />
                  <span className="mt-1.5 truncate text-[10px] text-muted">
                    {points.length <= 12 || idx % Math.ceil(points.length / 8) === 0
                      ? p.label.slice(5)
                      : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export function BreakdownBarList({
  title,
  subtitle,
  items,
  emptyMessage = "No breakdown data available.",
}: {
  title: string;
  subtitle?: string;
  items: Array<{ label: string; value: number; formattedValue: string; subLabel?: string }>;
  emptyMessage?: string;
}) {
  const max = Math.max(...items.map((i) => i.value), 0);

  return (
    <section className="surface-panel p-4 md:p-5">
      <div className="mb-3">
        <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">{title}</h3>
        {subtitle ? <p className="text-xs text-muted">{subtitle}</p> : null}
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted">{emptyMessage}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => {
            const pct = max > 0 ? Math.max(2, Math.round((item.value / max) * 100)) : 0;
            return (
              <li key={item.label} className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-[var(--color-text-primary)]">
                    {item.label}
                  </span>
                  <span className="shrink-0 tabular-nums font-semibold">
                    {item.formattedValue}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-low)]">
                  <div
                    className="h-full rounded-full bg-[var(--color-primary)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {item.subLabel ? <p className="text-[11px] text-muted">{item.subLabel}</p> : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
