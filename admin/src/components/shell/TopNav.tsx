import { useState } from "react";
import { Link } from "react-router-dom";
import { IconBell, IconMenu, IconPanelLeft, IconSearch } from "@/components/admin/icons";
import { IconButton } from "@/components/ui/Button";
import { NotificationsPanel, type NotificationItem } from "@/components/shell/NotificationsPanel";
import { ProfileMenu } from "@/components/shell/ProfileMenu";
import { env } from "@/config/env";
import { parseTarget } from "@/config/navigation";
import { useUi } from "@/context/UiContext";
import { useAdminNav } from "@/hooks/useAdminNav";

export function TopNav({ notifications }: { notifications: NotificationItem[] }) {
  const { sidebarCollapsed, toggleSidebar, setCommandOpen, setMobileNavOpen } = useUi();
  const { active, activeGroup } = useAdminNav();
  const [notesOpen, setNotesOpen] = useState(false);

  const groupHome = activeGroup?.entries.find((e) => e.mapping !== "context" && e.mapping !== "shortcut" && e.to);
  const groupHref = groupHome?.to ? parseTarget(groupHome.to).pathname : null;

  return (
    <>
      <header className="sticky top-0 z-10 flex h-[var(--topnav-height)] items-center gap-2 border-b border-[var(--color-border)] bg-[var(--color-canvas)]/95 px-3 backdrop-blur md:px-6">
        <IconButton label="Open navigation" className="lg:hidden" onClick={() => setMobileNavOpen(true)}>
          <IconMenu className="h-5 w-5" />
        </IconButton>
        <IconButton
          label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="max-lg:hidden"
          onClick={toggleSidebar}
          aria-expanded={!sidebarCollapsed}
        >
          <IconPanelLeft open={!sidebarCollapsed} className="h-[18px] w-[18px]" />
        </IconButton>

        {active && activeGroup ? (
          <nav aria-label="Current section" className="hidden min-w-0 max-w-[22rem] shrink items-center gap-1.5 text-sm xl:flex">
            {groupHref ? (
              <Link to={groupHref} className="truncate text-muted admin-transition hover:text-[var(--color-text-primary)]">
                {activeGroup.label}
              </Link>
            ) : (
              <span className="truncate text-muted">{activeGroup.label}</span>
            )}
            <span aria-hidden className="text-muted">
              ›
            </span>
            <span aria-current="page" className="truncate font-semibold text-[var(--color-text-primary)]">
              {active.label}
            </span>
          </nav>
        ) : null}

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="ml-1 flex min-w-0 flex-1 items-center gap-2 rounded-[var(--radius-pill)] border border-transparent bg-white px-4 py-2.5 text-left text-sm text-muted shadow-[var(--shadow-sm)] admin-transition hover:border-[var(--color-primary)]/30 xl:ml-4"
        >
          <IconSearch className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
          <span className="truncate">Search admin pages…</span>
          <kbd className="ml-auto hidden rounded-[var(--radius-sm)] bg-[var(--color-surface-low)] px-2 py-0.5 text-[10px] font-semibold text-muted sm:inline">
            Ctrl K
          </kbd>
        </button>
        <IconButton
          label="Notifications"
          className="relative !rounded-full bg-white shadow-[var(--shadow-sm)]"
          onClick={() => setNotesOpen(true)}
        >
          <IconBell className="h-4 w-4" />
          {notifications.length > 0 ? (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--color-danger)]" />
          ) : null}
        </IconButton>
        <ProfileMenu />
      </header>

      {env.isDevelopment ? (
        <div className="env-banner bg-[var(--color-warning-soft)] px-4 py-1.5 text-center text-xs text-[var(--color-warning)]">
          Development data / local admin — not production. Metrics reflect the connected API
          environment.
        </div>
      ) : null}

      <NotificationsPanel open={notesOpen} onClose={() => setNotesOpen(false)} items={notifications} />
    </>
  );
}
