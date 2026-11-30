export type TabItem = {
  id: string;
  label: string;
  value: string;
  count?: number;
};

export function TabNavigation({
  tabs,
  value,
  onChange,
  ariaLabel = "Filters",
}: {
  tabs: TabItem[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex flex-wrap gap-1 rounded-[var(--radius-pill)] bg-[var(--color-canvas)] p-1"
    >
      {tabs.map((tab) => {
        const selected = value === tab.value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab.value)}
            className={`rounded-[var(--radius-pill)] px-3.5 py-1.5 text-sm font-semibold admin-transition ${
              selected
                ? "bg-white text-[var(--color-primary)] shadow-[var(--shadow-sm)]"
                : "text-muted hover:text-[var(--color-text-primary)]"
            }`}
          >
            {tab.label}
            {typeof tab.count === "number" ? (
              <span className="ml-1.5 text-[11px] opacity-70">{tab.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
