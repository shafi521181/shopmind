"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import type { AccountNavItem } from "@/types/account";

export const accountNav: AccountNavItem[] = [
  { id: "overview", label: "Overview", href: "/account" },
  { id: "orders", label: "Orders", href: "/account/orders" },
  { id: "wishlist", label: "Wishlist", href: "/wishlist" },
  { id: "addresses", label: "Addresses", href: "/account/addresses" },
  { id: "profile", label: "Profile", href: "/account/profile" },
  { id: "notifications", label: "Notifications", href: "/account/notifications" },
  { id: "security", label: "Security", href: "/account/security" },
  { id: "returns", label: "Returns", href: "/account/returns" },
];

export function AccountSidebar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Account" className="space-y-1">
      {accountNav.map((item) => {
        const active =
          item.href === "/account"
            ? pathname === "/account"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.id}
            href={item.href}
            className={cn(
              "block rounded-full px-4 py-2.5 text-[length:var(--text-label-md)] font-semibold transition",
              active
                ? "bg-soft-violet text-ai-violet"
                : "text-muted hover:bg-surface-low hover:text-charcoal",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
