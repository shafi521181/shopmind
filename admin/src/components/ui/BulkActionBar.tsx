import { Button } from "@/components/ui/Button";

export type BulkAction = {
  id: string;
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  disabled?: boolean;
};

/** Floating selection toolbar — visual foundation for M2; wire bulk ops in M3/M4. */
export function BulkActionBar({
  count,
  actions,
  onClear,
}: {
  count: number;
  actions: BulkAction[];
  onClear?: () => void;
}) {
  if (count <= 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-6 z-[var(--z-bulk)] flex justify-center px-4"
      role="region"
      aria-label="Bulk actions"
    >
      <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-white px-3 py-2 shadow-[var(--shadow-bulk)]">
        <span className="rounded-[var(--radius-pill)] bg-[var(--color-primary-soft)] px-2.5 py-1 text-xs font-bold text-[var(--color-primary)]">
          {count} selected
        </span>
        {actions.map((action) => (
          <Button
            key={action.id}
            size="sm"
            variant={action.variant ?? "secondary"}
            disabled={action.disabled}
            onClick={action.onClick}
          >
            {action.label}
          </Button>
        ))}
        {onClear ? (
          <Button size="sm" variant="ghost" onClick={onClear}>
            Clear
          </Button>
        ) : null}
      </div>
    </div>
  );
}
