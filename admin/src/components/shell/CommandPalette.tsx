import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { searchNav } from "@/config/navigation";
import { useUi } from "@/context/UiContext";
import { useAdminNav } from "@/hooks/useAdminNav";

export function CommandPalette() {
  const { commandOpen, setCommandOpen, setMobileNavOpen } = useUi();
  const { groups } = useAdminNav();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen(!commandOpen);
      }
      if (e.key === "Escape") setCommandOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commandOpen, setCommandOpen]);

  const items = useMemo(() => searchNav(groups, query, 20), [groups, query]);
  const selected = Math.min(cursor, Math.max(items.length - 1, 0));

  if (!commandOpen) return null;

  const go = (to: string) => {
    navigate(to);
    setCommandOpen(false);
    setMobileNavOpen(false);
    setQuery("");
    setCursor(0);
  };

  return (
    <div className="fixed inset-0 z-[var(--z-command)] flex items-start justify-center bg-[rgb(23_23_23_/0.4)] p-4 pt-[12vh]">
      <div
        role="dialog"
        aria-label="Command palette"
        className="w-full max-w-xl overflow-hidden rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-md)]"
      >
        <input
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setCursor(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setCursor(Math.min(selected + 1, items.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setCursor(Math.max(selected - 1, 0));
            } else if (e.key === "Enter" && items[selected]) {
              e.preventDefault();
              go(items[selected].to);
            }
          }}
          placeholder="Search admin pages by name or keyword…"
          aria-label="Search admin pages"
          className="w-full border-b border-[var(--color-border)] px-4 py-3 text-sm outline-none"
        />
        <ul className="max-h-80 overflow-auto p-2">
          {!query.trim() ? (
            <li className="px-3 py-4 text-sm text-muted">Type a page, group or keyword — e.g. “coupon”, “attribute”, “payment”.</li>
          ) : items.length === 0 ? (
            <li className="px-3 py-4 text-sm text-muted">No matches</li>
          ) : (
            items.map((item, i) => (
              <li key={`${item.groupId}-${item.id}`}>
                <button
                  type="button"
                  className={`flex w-full items-center justify-between gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left text-sm hover:bg-[var(--color-soft-violet)] ${
                    i === selected ? "bg-[var(--color-soft-violet)]" : ""
                  }`}
                  onClick={() => go(item.to)}
                >
                  <span>{item.label}</span>
                  <span className="shrink-0 text-xs text-muted">{item.groupLabel}</span>
                </button>
              </li>
            ))
          )}
        </ul>
        <p className="border-t border-[var(--color-border)] px-4 py-2 text-[11px] text-muted">
          Ctrl/⌘ K · ↑↓ Enter · Esc to close · Routes still require backend permissions
        </p>
      </div>
    </div>
  );
}
