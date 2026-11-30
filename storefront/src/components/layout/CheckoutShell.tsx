import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "./BrandLogo";

/** Reduced chrome for checkout — no promo duplication, no AI launcher. */
export function CheckoutShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-warm-ivory">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-[length:var(--text-label-md)] focus:font-semibold focus:text-charcoal focus:shadow-[var(--shadow-md)]"
      >
        Skip to content
      </a>
      <header className="border-b border-border bg-white">
        <div className="container-shop flex h-16 items-center justify-between">
          <BrandLogo compact />
          <p className="text-[length:var(--text-label-md)] font-semibold text-muted">
            Checkout
          </p>
          <Link
            href="/cart"
            className="text-[length:var(--text-label-md)] font-semibold text-ai-violet hover:underline"
          >
            Back to bag
          </Link>
        </div>
      </header>
      <main id="main-content" className="flex-1" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
