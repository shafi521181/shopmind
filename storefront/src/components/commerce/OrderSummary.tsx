import { formatMoney } from "@/lib/format-money";
import { cn } from "@/lib/cn";
import type { OrderSummaryLine } from "@/types/commerce";

export function OrderSummary({
  lines,
  className,
  title = "Order summary",
}: {
  lines: OrderSummaryLine[];
  className?: string;
  title?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-border bg-white p-5 shadow-[var(--shadow-card)]",
        className,
      )}
      aria-label={title}
    >
      <h2 className="mb-4 text-[length:var(--text-headline-sm)] font-semibold">{title}</h2>
      <dl className="space-y-3">
        {lines.map((line) => (
          <div
            key={line.id}
            className={cn(
              "flex items-center justify-between gap-4 text-[length:var(--text-body-md)]",
              line.emphasis === "total" && "border-t border-border pt-3 text-[length:var(--text-price)] font-bold",
              line.emphasis === "discount" && "text-success",
            )}
          >
            <dt>{line.label}</dt>
            <dd>{formatMoney(line.amount)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
