import { NavLink } from "react-router-dom";

export type SubnavItem = { to: string; label: string; end?: boolean };

export function CommerceSubnav({ items }: { items: SubnavItem[] }) {
  return (
    <nav
      className="-mx-1 flex gap-1 overflow-x-auto pb-1 text-sm"
      aria-label="Section navigation"
    >
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            `whitespace-nowrap rounded-full px-3 py-1.5 font-medium ${
              isActive
                ? "bg-[var(--color-soft-violet)] text-[var(--color-ai-violet)]"
                : "text-muted hover:bg-[var(--color-surface-low)] hover:text-[var(--color-charcoal)]"
            }`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
