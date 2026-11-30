"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { primaryNav, isNavActive, type NavItem } from "@/config/navigation";
import { useShell } from "@/providers/ShellProvider";
import { IconButton } from "@/components/ui/IconButton";
import { Heart, Menu, Search, ShoppingBag, User } from "@/components/icons";
import { BrandLogo } from "./BrandLogo";
import { SearchBar } from "./SearchBar";
import { SearchOverlay } from "./SearchOverlay";
import { MobileNavDrawer } from "./MobileNavDrawer";
import { useCartDrawer } from "@/providers/CartDrawerProvider";
import { useCommerce } from "@/providers/CommerceProvider";
import { useWishlist } from "@/providers/WishlistProvider";
import { cn } from "@/lib/cn";

export function SiteHeader({
  sticky = true,
  navItems = primaryNav,
}: {
  sticky?: boolean;
  navItems?: NavItem[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString() ? `?${searchParams.toString()}` : "";
  const { counts, isAuthenticated } = useShell();
  const { hydrated: cartHydrated } = useCommerce();
  const { hydrated: wishlistHydrated } = useWishlist();
  const { openCart } = useCartDrawer();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const openSearchRef = useRef<HTMLButtonElement>(null);

  // Avoid SSR/client mismatch — counts come from localStorage after mount.
  const cartCount = cartHydrated ? counts.cartItemCount : 0;
  const wishlistCount = wishlistHydrated ? counts.wishlistItemCount : 0;

  return (
    <>
      <header
        className={cn(
          "z-50 border-b border-border/50 bg-warm-ivory/85 backdrop-blur-xl",
          sticky && "sticky top-0",
        )}
      >
        <div className="container-shop flex h-14 items-center gap-3 lg:h-16 xl:gap-5">
          <IconButton
            label="Open menu"
            className="xl:hidden"
            onClick={() => setMenuOpen(true)}
          >
            <Menu className="h-5 w-5" strokeWidth={1.6} />
          </IconButton>

          <BrandLogo className="shrink-0" />

          <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Primary">
            {navItems.map((item) => {
              const active = isNavActive(pathname, search, item);
              const children = item.children ?? [];
              if (children.length === 0) {
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-[length:var(--text-label-md)] font-medium tracking-[-0.01em] transition",
                      active ? "font-semibold text-primary" : "text-muted hover:text-charcoal",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              }
              return (
                <div key={item.id} className="group relative">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    aria-haspopup="true"
                    className={cn(
                      "inline-flex items-center rounded-full px-3 py-1.5 text-[length:var(--text-label-md)] font-medium tracking-[-0.01em] transition",
                      active ? "font-semibold text-primary" : "text-muted hover:text-charcoal",
                    )}
                  >
                    {item.label}
                  </Link>
                  <div
                    className="invisible absolute left-0 top-full z-50 min-w-[220px] pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
                    role="menu"
                    aria-label={`${item.label} submenu`}
                  >
                    <ul className="rounded-xl border border-border bg-white p-2 shadow-[var(--shadow-md)]">
                      {children.map((child) => (
                        <li key={child.id} role="none">
                          <Link
                            role="menuitem"
                            href={child.href}
                            className="block rounded-lg px-3 py-2 text-[length:var(--text-label-md)] text-charcoal hover:bg-surface-low"
                          >
                            {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </nav>

          <div className="mx-auto hidden min-w-0 max-w-xl flex-1 md:block">
            <SearchBar />
          </div>

          <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
            <IconButton
              ref={openSearchRef}
              label="Open search"
              className="md:hidden"
              onClick={() => setSearchOpen(true)}
            >
              <Search className="h-5 w-5" strokeWidth={1.6} />
            </IconButton>

            {isAuthenticated ? (
              <Link
                href="/account"
                className="hidden min-h-10 items-center gap-1.5 rounded-full px-2.5 text-[length:var(--text-label-md)] font-medium text-muted transition hover:text-charcoal sm:inline-flex"
              >
                <User className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden />
                Account
              </Link>
            ) : (
              <Link
                href="/login"
                className="hidden min-h-10 items-center gap-1.5 rounded-full px-2.5 text-[length:var(--text-label-md)] font-medium text-muted transition hover:text-charcoal sm:inline-flex"
              >
                <User className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden />
                Sign in
              </Link>
            )}

            <Link
              href="/wishlist"
              className="relative inline-flex min-h-10 min-w-10 items-center justify-center rounded-full text-muted transition hover:bg-surface-low hover:text-charcoal"
              aria-label={`Wishlist, ${wishlistCount} items`}
            >
              <Heart className="h-5 w-5" strokeWidth={1.6} />
              {wishlistCount > 0 ? (
                <CountBadge value={wishlistCount} tone="primary" />
              ) : null}
            </Link>

            <button
              type="button"
              onClick={openCart}
              className="inline-flex min-h-10 items-center gap-2 rounded-full py-1 pl-1.5 pr-2.5 transition hover:bg-surface-low"
              aria-label={`Bag, ${cartCount} items`}
            >
              <span className="relative inline-flex min-h-9 min-w-9 items-center justify-center text-charcoal">
                <ShoppingBag className="h-5 w-5" strokeWidth={1.6} aria-hidden />
                {cartCount > 0 ? (
                  <CountBadge value={cartCount} tone="promo" />
                ) : null}
              </span>
              <span className="hidden text-[length:var(--text-label-sm)] font-medium uppercase tracking-wider text-muted md:inline">
                Bag
              </span>
            </button>
          </div>
        </div>
      </header>

      <MobileNavDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        pathname={pathname}
        search={search}
        isAuthenticated={isAuthenticated}
        items={navItems}
      />
      <SearchOverlay
        open={searchOpen}
        onClose={() => {
          setSearchOpen(false);
          openSearchRef.current?.focus();
        }}
      />
    </>
  );
}

function CountBadge({
  value,
  tone,
}: {
  value: number;
  tone: "primary" | "promo";
}) {
  return (
    <span
      className={cn(
        "absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold",
        tone === "primary"
          ? "bg-primary text-on-primary"
          : "bg-secondary-container text-on-secondary-container",
      )}
    >
      {value > 99 ? "99+" : value}
    </span>
  );
}
