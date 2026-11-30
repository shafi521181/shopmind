/** Inline SVG nav icons — no icon-library dependency (M2 perf). */

import type { NavIconName } from "@/config/navigation";

type IconProps = { className?: string; title?: string };

function Svg({
  children,
  className = "h-4 w-4",
  title,
}: {
  children: React.ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

export function IconHome(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 10v10h14V10" />
    </Svg>
  );
}

export function IconOrders(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 4h10l1 4H6l1-4Z" />
      <path d="M6 8v12h12V8" />
      <path d="M9 12h6" />
    </Svg>
  );
}

export function IconCatalog(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </Svg>
  );
}

export function IconInventory(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 8h16v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Z" />
      <path d="M8 8V6a4 4 0 0 1 8 0v2" />
    </Svg>
  );
}

export function IconPos(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M7 9h10M7 13h6" />
    </Svg>
  );
}

export function IconCustomers(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="9" cy="8" r="3" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M3 19c1.5-3 4-4.5 6-4.5s4.5 1.5 6 4.5" />
      <path d="M14.5 14.5c1.2-.4 2.6-.4 4.5.5" />
    </Svg>
  );
}

export function IconB2b(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 20h18" />
      <path d="M5 20V9l7-5 7 5v11" />
      <path d="M10 20v-5h4v5" />
    </Svg>
  );
}

export function IconSupport(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8" />
      <path d="M9.5 9.5a2.5 2.5 0 0 1 5 1c0 1.5-2.5 2-2.5 3.5" />
      <path d="M12 17h.01" />
    </Svg>
  );
}

export function IconGrowth(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 19V5" />
      <path d="M4 19h16" />
      <path d="M8 15l3-4 3 2 4-6" />
    </Svg>
  );
}

export function IconLoyalty(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3 14.5 9.5 21 10l-5 4.2L17.5 21 12 17.8 6.5 21 8 14.2 3 10l6.5-.5L12 3Z" />
    </Svg>
  );
}

export function IconAi(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
      <circle cx="12" cy="12" r="4.5" />
    </Svg>
  );
}

export function IconCms(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 5h14v14H5z" />
      <path d="M5 10h14M10 5v14" />
    </Svg>
  );
}

export function IconReviews(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m12 4 1.8 4.8L19 10l-4 3.2L16.5 19 12 15.8 7.5 19 9 13.2 5 10l5.2-1.2L12 4Z" />
    </Svg>
  );
}

export function IconFinance(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7v10M9.5 9.5c.6-1 1.6-1.5 2.5-1.5 1.5 0 2.5.8 2.5 2s-1 2-2.5 2-2.5.8-2.5 2 1 2 2.5 2c.9 0 1.9-.5 2.5-1.5" />
    </Svg>
  );
}

export function IconAnalytics(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 19V5" />
      <path d="M4 19h16" />
      <path d="M8 16V11M12 16V8M16 16v-3" />
    </Svg>
  );
}

export function IconStaff(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 19c1.8-3.2 4-4.5 7-4.5s5.2 1.3 7 4.5" />
    </Svg>
  );
}

export function IconSettings(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2M12 19v2M4.9 6.5l1.5 1.5M17.6 16l1.5 1.5M3 12h2M19 12h2M4.9 17.5l1.5-1.5M17.6 8l1.5-1.5" />
    </Svg>
  );
}

export function IconSearch(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="11" cy="11" r="6" />
      <path d="m16 16 4 4" />
    </Svg>
  );
}

export function IconBell(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 9a6 6 0 0 1 12 0c0 7 2 7 2 7H4s2 0 2-7" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </Svg>
  );
}

export function IconMenu(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Svg>
  );
}

export function IconChevron(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m8 10 4 4 4-4" />
    </Svg>
  );
}

export function IconMore(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="6" cy="12" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12" r="1.25" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function IconFilter(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 6h16l-6 7v5l-4 2v-7L4 6Z" />
    </Svg>
  );
}

export function IconLayoutDashboard(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="3" width="7.5" height="9" rx="1.5" />
      <rect x="13.5" y="3" width="7.5" height="5" rx="1.5" />
      <rect x="13.5" y="11" width="7.5" height="10" rx="1.5" />
      <rect x="3" y="15" width="7.5" height="6" rx="1.5" />
    </Svg>
  );
}

export function IconMonitor(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="2.5" y="3.5" width="19" height="13" rx="2" />
      <path d="M8 20.5h8M12 16.5v4" />
    </Svg>
  );
}

export function IconPackage(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 2.8 20 7.3v9.4l-8 4.5-8-4.5V7.3l8-4.5Z" />
      <path d="M4 7.3 12 12l8-4.7M12 12v9.2M8 5.1l8 4.6" />
    </Svg>
  );
}

export function IconShoppingCart(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="9" cy="20" r="1.3" />
      <circle cx="18" cy="20" r="1.3" />
      <path d="M2.5 3.5H5l2.4 11.1a1.5 1.5 0 0 0 1.5 1.2h8.7a1.5 1.5 0 0 0 1.5-1.1L21 7H6" />
    </Svg>
  );
}

export function IconWarehouse(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 21V8.5L12 3l9 5.5V21" />
      <path d="M7 21v-8.5h10V21M7 16.5h10" />
    </Svg>
  );
}

export function IconMegaphone(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3.5 10.5v3a1 1 0 0 0 1 1H7l8 4.5V5L7 9.5H4.5a1 1 0 0 0-1 1Z" />
      <path d="M18.5 9a4.5 4.5 0 0 1 0 6M7.5 14.5 9 20h2.5L10 14.8" />
    </Svg>
  );
}

export function IconPanelsTopLeft(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M9 21V9" />
    </Svg>
  );
}

export function IconBrainCircuit(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 5a3 3 0 0 0-5.6-1.2A3 3 0 0 0 4 8.5a3 3 0 0 0 .3 5.3A3 3 0 0 0 7 19a3 3 0 0 0 5 .9" />
      <path d="M12 5a3 3 0 0 1 5.6-1.2A3 3 0 0 1 20 8.5a3 3 0 0 1-.3 5.3A3 3 0 0 1 17 19a3 3 0 0 1-5 .9" />
      <path d="M12 5v15M12 10h2.5M12 14.5H9.5" />
    </Svg>
  );
}

export function IconChartCombined(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 20v-5M11 20v-8M17 20v-5" />
      <path d="m4 10 6-5 4.5 4L20 4.5" />
    </Svg>
  );
}

export function IconWallet(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M17 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H5" />
      <path d="M21 11.5h-3.5a1.75 1.75 0 0 0 0 3.5H21" />
    </Svg>
  );
}

export function IconBuilding(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17M16 9h3a1 1 0 0 1 1 1v11M3 21h18" />
      <path d="M10 7h2M10 11h2M10 15h2" />
    </Svg>
  );
}

export function IconMessageSquare(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M20 15a2 2 0 0 1-2 2H8l-4.5 3.5V5a2 2 0 0 1 2-2H18a2 2 0 0 1 2 2v10Z" />
    </Svg>
  );
}

export function IconGlobe(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.4 2.6 3.6 5.6 3.6 9S14.4 18.4 12 21c-2.4-2.6-3.6-5.6-3.6-9S9.6 5.6 12 3Z" />
    </Svg>
  );
}

export function IconShieldCheck(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3 4.5 6v6c0 4.4 3.1 7.7 7.5 9 4.4-1.3 7.5-4.6 7.5-9V6L12 3Z" />
      <path d="m9 12 2 2 4-4" />
    </Svg>
  );
}

export function IconPanelLeft({ open, ...props }: IconProps & { open: boolean }) {
  return (
    <Svg {...props}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18" />
      <path d={open ? "m16 15-3-3 3-3" : "m13 9 3 3-3 3"} />
    </Svg>
  );
}

export function IconClose(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Svg>
  );
}

const NAV_ICON_MAP: Record<NavIconName, (p: IconProps) => React.ReactElement> = {
  "layout-dashboard": IconLayoutDashboard,
  monitor: IconMonitor,
  package: IconPackage,
  "shopping-cart": IconShoppingCart,
  users: IconCustomers,
  warehouse: IconWarehouse,
  megaphone: IconMegaphone,
  "panels-top-left": IconPanelsTopLeft,
  "brain-circuit": IconBrainCircuit,
  "chart-no-axes-combined": IconChartCombined,
  wallet: IconWallet,
  "building-2": IconBuilding,
  "message-square": IconMessageSquare,
  globe: IconGlobe,
  "shield-check": IconShieldCheck,
  bell: IconBell,
  settings: IconSettings,
};

export function NavIcon({ name, className }: { name: NavIconName; className?: string }) {
  const Comp = NAV_ICON_MAP[name];
  return <Comp className={className} />;
}
