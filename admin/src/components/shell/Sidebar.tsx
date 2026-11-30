import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { IconChevron, IconClose, IconPanelLeft, IconSearch, NavIcon } from "@/components/admin/icons";
import { searchNav, type ActiveNav, type NavEntry, type NavGroup } from "@/config/navigation";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { useAdminNav } from "@/hooks/useAdminNav";

const EXPANDED_KEY = "shopmind.admin.nav.expanded";
const DESKTOP_QUERY = "(min-width: 1024px)";

function readExpanded(): Record<string, boolean> {
  try {
    const raw = window.sessionStorage.getItem(EXPANDED_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function useExpandedGroups(activeGroupId: string | null) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>(readExpanded);
  const [autoOpened, setAutoOpened] = useState<string | null>(null);

  if (activeGroupId && activeGroupId !== autoOpened) {
    setAutoOpened(activeGroupId);
    if (!expanded[activeGroupId]) setExpanded((prev) => ({ ...prev, [activeGroupId]: true }));
  }

  useEffect(() => {
    try {
      window.sessionStorage.setItem(EXPANDED_KEY, JSON.stringify(expanded));
    } catch {
      /* storage unavailable — expansion still works for this render tree */
    }
  }, [expanded]);

  const toggle = (id: string) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  const open = (id: string) => setExpanded((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  return { expanded, toggle, open };
}

const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

type Tooltip = { label: string; top: number; left: number } | null;

type PanelProps = {
  variant: "desktop" | "drawer";
  collapsed: boolean;
  groups: NavGroup[];
  active: ActiveNav;
  expanded: Record<string, boolean>;
  onToggleGroup: (id: string) => void;
  onOpenGroup: (id: string) => void;
  onNavigate?: () => void;
  onClose?: () => void;
  searchRef: React.RefObject<HTMLInputElement | null>;
};

function entryHref(entry: NavEntry, pathname: string): string {
  return entry.mapping === "context" ? pathname : (entry.to as string);
}

function SidebarPanel({
  variant,
  collapsed,
  groups,
  active,
  expanded,
  onToggleGroup,
  onOpenGroup,
  onNavigate,
  onClose,
  searchRef,
}: PanelProps) {
  const { user } = useAuth();
  const { setSidebarCollapsed } = useUi();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const baseId = useId();
  const [query, setQuery] = useState("");
  const [tooltip, setTooltip] = useState<Tooltip>(null);
  const focusSearchOnExpand = useRef(false);

  const results = useMemo(() => searchNav(groups, query), [groups, query]);

  useEffect(() => {
    if (!collapsed && focusSearchOnExpand.current) {
      focusSearchOnExpand.current = false;
      searchRef.current?.focus();
    }
  }, [collapsed, searchRef]);

  const showTooltip = (label: string, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    setTooltip({ label, top: rect.top + rect.height / 2, left: rect.right + 10 });
  };
  const hideTooltip = () => setTooltip(null);

  const go = (to: string) => {
    setQuery("");
    navigate(to);
    onNavigate?.();
  };

  const roleLabel = user?.staff_role ? String(user.staff_role).replace(/_/g, " ") : "Staff";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className={`flex h-[var(--topnav-height)] shrink-0 items-center gap-2 ${collapsed ? "justify-center px-2" : "px-3"}`}>
        <Link
          to="/"
          onClick={onNavigate}
          className={`flex min-w-0 items-center gap-2.5 rounded-[var(--radius-md)] ${collapsed ? "" : "flex-1 px-1"}`}
          aria-label="ShopMind AI dashboard"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] font-editorial text-lg text-white">
            S
          </span>
          {collapsed ? null : (
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold tracking-tight text-[var(--color-text-primary)]">ShopMind AI</span>
              <span className="block text-[11px] text-muted">Operations</span>
            </span>
          )}
        </Link>
        {variant === "drawer" ? (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-secondary)] admin-transition hover:bg-white"
            aria-label="Close navigation"
          >
            <IconClose className="h-5 w-5" />
          </button>
        ) : collapsed ? null : (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(true)}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-secondary)] admin-transition hover:bg-white"
            aria-label="Collapse sidebar"
          >
            <IconPanelLeft open className="h-[18px] w-[18px]" />
          </button>
        )}
      </div>

      <div className={`shrink-0 pb-2 ${collapsed ? "px-2" : "px-3"}`}>
        {collapsed ? (
          <button
            type="button"
            className="mx-auto flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-secondary)] admin-transition hover:bg-white"
            aria-label="Search menu"
            onMouseEnter={(e) => showTooltip("Search menu", e.currentTarget)}
            onMouseLeave={hideTooltip}
            onFocus={(e) => showTooltip("Search menu", e.currentTarget)}
            onBlur={hideTooltip}
            onClick={() => {
              hideTooltip();
              focusSearchOnExpand.current = true;
              setSidebarCollapsed(false);
            }}
          >
            <IconSearch className="h-[18px] w-[18px]" />
          </button>
        ) : (
          <label className="relative block">
            <span className="sr-only">Search menu</span>
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)]" />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && results[0]) {
                  e.preventDefault();
                  go(results[0].to);
                }
                if (e.key === "Escape" && query) {
                  e.stopPropagation();
                  setQuery("");
                }
              }}
              placeholder="Search menu…"
              aria-controls={`${baseId}-results`}
              className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white pl-9 pr-3 text-sm text-[var(--color-text-primary)] outline-none admin-transition placeholder:text-[var(--color-text-secondary)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15"
            />
          </label>
        )}
      </div>

      <nav
        className={`min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3 ${collapsed ? "px-2" : "px-3"}`}
        aria-label="Admin navigation"
        onScroll={hideTooltip}
      >
        {!collapsed && query.trim() ? (
          <div id={`${baseId}-results`} role="region" aria-label="Menu search results" aria-live="polite">
            {results.length === 0 ? (
              <p className="px-2 py-3 text-sm text-muted">No menu items match “{query.trim()}”.</p>
            ) : (
              <ul className="flex flex-col gap-0.5">
                {results.map((r) => (
                  <li key={`${r.groupId}-${r.id}`}>
                    <Link
                      to={r.to}
                      onClick={(e) => {
                        e.preventDefault();
                        go(r.to);
                      }}
                      className="block rounded-[var(--radius-md)] px-2.5 py-2 admin-transition hover:bg-white"
                    >
                      <span className="block text-sm font-medium text-[var(--color-text-primary)]">{r.label}</span>
                      <span className="block text-[11px] text-muted">{r.groupLabel}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {groups.map((group) => {
              const isActiveGroup = active?.groupId === group.id;
              const open = Boolean(expanded[group.id]);
              const panelId = `${baseId}-${group.id}`;
              const entries = group.entries.filter((e) => e.mapping !== "context" || active?.entryId === e.id);

              if (collapsed) {
                return (
                  <li key={group.id}>
                    <button
                      type="button"
                      aria-label={group.label}
                      aria-current={isActiveGroup ? "true" : undefined}
                      onMouseEnter={(e) => showTooltip(group.label, e.currentTarget)}
                      onMouseLeave={hideTooltip}
                      onFocus={(e) => showTooltip(group.label, e.currentTarget)}
                      onBlur={hideTooltip}
                      onClick={() => {
                        hideTooltip();
                        onOpenGroup(group.id);
                        setSidebarCollapsed(false);
                      }}
                      className={`relative mx-auto flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] admin-transition ${
                        isActiveGroup
                          ? "bg-[var(--color-primary)] text-white shadow-[var(--shadow-sm)]"
                          : "text-[var(--color-text-secondary)] hover:bg-white hover:text-[var(--color-text-primary)]"
                      }`}
                    >
                      <NavIcon name={group.icon} className="h-[18px] w-[18px]" />
                    </button>
                  </li>
                );
              }

              return (
                <li key={group.id}>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => onToggleGroup(group.id)}
                    className={`flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-2 py-2 text-left text-[13px] font-semibold admin-transition ${
                      isActiveGroup
                        ? "text-[var(--color-primary)]"
                        : "text-[var(--color-text-primary)] hover:bg-white/80"
                    }`}
                  >
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] ${
                        isActiveGroup
                          ? "bg-[var(--color-primary)] text-white"
                          : "bg-white text-[var(--color-text-secondary)] shadow-[var(--shadow-sm)]"
                      }`}
                      aria-hidden
                    >
                      <NavIcon name={group.icon} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{group.label}</span>
                    <IconChevron
                      className={`h-3.5 w-3.5 shrink-0 text-[var(--color-text-secondary)] admin-transition ${open ? "" : "-rotate-90"}`}
                    />
                  </button>
                  {open ? (
                    <ul id={panelId} className="mb-1.5 ml-[1.45rem] mt-0.5 flex flex-col gap-0.5 border-l border-[var(--color-border)] pl-2.5">
                      {entries.map((entry) => {
                        const current = active?.entryId === entry.id;
                        return (
                          <li key={entry.id}>
                            <Link
                              to={entryHref(entry, pathname)}
                              onClick={onNavigate}
                              aria-current={current ? "page" : undefined}
                              className={`relative block truncate rounded-[var(--radius-sm)] px-2.5 py-1.5 text-[13px] admin-transition ${
                                current
                                  ? "bg-white font-semibold text-[var(--color-primary)] shadow-[var(--shadow-sm)] before:absolute before:-left-[11px] before:inset-y-1.5 before:w-0.5 before:rounded-full before:bg-[var(--color-primary)] before:content-['']"
                                  : "text-[var(--color-text-secondary)] hover:bg-white/80 hover:text-[var(--color-text-primary)]"
                              }`}
                            >
                              {entry.label}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </nav>

      {user ? (
        <div className={`shrink-0 border-t border-[var(--color-border)] py-3 ${collapsed ? "px-2" : "px-3"}`}>
          <div className={`flex items-center gap-2.5 ${collapsed ? "justify-center" : "px-1"}`} title={collapsed ? `${user.name} · ${roleLabel}` : undefined}>
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-ai-violet)] text-xs font-bold text-white"
              aria-hidden={!collapsed}
              aria-label={collapsed ? `Signed in as ${user.name}, ${roleLabel}` : undefined}
              role={collapsed ? "img" : undefined}
            >
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            {collapsed ? null : (
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-[var(--color-text-primary)]">{user.name}</span>
                <span className="block truncate text-[11px] capitalize text-muted">{roleLabel}</span>
              </span>
            )}
          </div>
        </div>
      ) : null}

      {tooltip && collapsed ? (
        <span
          role="tooltip"
          className="pointer-events-none fixed z-[var(--z-nav-tooltip)] -translate-y-1/2 whitespace-nowrap rounded-[var(--radius-sm)] bg-[var(--color-text-primary)] px-2.5 py-1.5 text-xs font-semibold text-white shadow-[var(--shadow-md)]"
          style={{ top: tooltip.top, left: tooltip.left }}
        >
          {tooltip.label}
        </span>
      ) : null}
    </div>
  );
}

export function Sidebar() {
  const { sidebarCollapsed, mobileNavOpen, setMobileNavOpen } = useUi();
  const { groups, active } = useAdminNav();
  const { expanded, toggle, open } = useExpandedGroups(active?.groupId ?? null);
  const location = useLocation();
  const navigationType = useNavigationType();
  const desktopSearchRef = useRef<HTMLInputElement | null>(null);
  const drawerSearchRef = useRef<HTMLInputElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const lastLocationKey = useRef(location.key);

  useEffect(() => {
    if (lastLocationKey.current === location.key) return;
    lastLocationKey.current = location.key;
    // Pages sync table filters with REPLACE navigations; only real page changes close the drawer.
    if (navigationType !== "REPLACE") setMobileNavOpen(false);
  }, [location.key, navigationType, setMobileNavOpen]);

  useEffect(() => {
    const mq = window.matchMedia?.(DESKTOP_QUERY);
    if (!mq) return;
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileNavOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [setMobileNavOpen]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawerSearchRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setMobileNavOpen(false);
        return;
      }
      if (e.key !== "Tab" || !drawerRef.current) return;
      const nodes = [...drawerRef.current.querySelectorAll<HTMLElement>(focusableSelector)];
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      trigger?.focus();
    };
  }, [mobileNavOpen, setMobileNavOpen]);

  const shared = { groups, active, expanded, onToggleGroup: toggle, onOpenGroup: open };

  return (
    <>
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 border-r border-[var(--color-border)] bg-[var(--color-sidebar)] admin-transition lg:block ${
          sidebarCollapsed ? "w-[var(--sidebar-collapsed)]" : "w-[var(--sidebar-width)]"
        }`}
        aria-label="Sidebar"
        data-collapsed={sidebarCollapsed ? "true" : "false"}
      >
        <SidebarPanel {...shared} variant="desktop" collapsed={sidebarCollapsed} searchRef={desktopSearchRef} />
      </aside>

      {mobileNavOpen ? (
        <div className="fixed inset-0 z-[var(--z-sidebar-mobile)] lg:hidden">
          <button
            type="button"
            tabIndex={-1}
            className="absolute inset-0 h-full w-full cursor-default bg-[rgb(23_23_23_/0.45)]"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
          />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="absolute inset-y-0 left-0 flex w-[min(86vw,var(--sidebar-width))] flex-col bg-[var(--color-sidebar)] shadow-[var(--shadow-lg)]"
          >
            <SidebarPanel
              {...shared}
              variant="drawer"
              collapsed={false}
              searchRef={drawerSearchRef}
              onNavigate={() => setMobileNavOpen(false)}
              onClose={() => setMobileNavOpen(false)}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
