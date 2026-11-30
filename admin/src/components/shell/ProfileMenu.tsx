import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";

export function ProfileMenu() {
  const { user, logout } = useAuth();
  const { density, setDensity, pushToast } = useUi();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  if (!user) return null;

  const roleLabel = user.staff_role
    ? String(user.staff_role).replace(/_/g, " ")
    : "Staff";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-[var(--radius-pill)] bg-white py-1.5 pl-1.5 pr-3 shadow-[var(--shadow-sm)] transition hover:shadow-[var(--shadow-md)]"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-ai-violet)] text-xs font-bold text-white">
          {user.name.slice(0, 1).toUpperCase()}
        </span>
        <span className="hidden min-w-0 text-left sm:block">
          <span className="block truncate text-sm font-semibold leading-tight text-[var(--color-charcoal)]">
            {user.name}
          </span>
          <span className="block truncate text-[11px] capitalize leading-tight text-muted">
            {roleLabel}
          </span>
        </span>
      </button>
      {open ? (
        <div className="absolute right-0 z-20 mt-2 w-64 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white p-2 shadow-[var(--shadow-md)]">
          <div className="border-b border-[var(--color-border)] px-2 py-2">
            <p className="text-sm font-semibold">{user.name}</p>
            <p className="text-xs text-muted">{user.email}</p>
            <p className="mt-1 text-[11px] capitalize text-muted">Role: {roleLabel}</p>
          </div>
          <button
            type="button"
            className="mt-1 w-full rounded-[var(--radius-md)] px-2 py-2 text-left text-sm hover:bg-[var(--color-surface-low)]"
            onClick={() => {
              const next = density === "comfortable" ? "compact" : "comfortable";
              setDensity(next);
              pushToast({
                title: "Table density updated",
                description: next === "compact" ? "Compact rows" : "Comfortable rows",
              });
              setOpen(false);
            }}
          >
            Density: {density}
          </button>
          <button
            type="button"
            className="w-full rounded-[var(--radius-md)] px-2 py-2 text-left text-sm text-[var(--color-error)] hover:bg-[var(--color-error-soft)]"
            onClick={async () => {
              await logout();
              navigate("/login");
            }}
          >
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}
