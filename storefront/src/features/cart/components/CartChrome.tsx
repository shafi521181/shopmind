"use client";

import { CartDrawer } from "./CartDrawer";
import { FloatingCartTab } from "./FloatingCartTab";

/** Floating bag tab + slide-over drawer for storefront chrome. */
export function CartChrome() {
  return (
    <>
      <FloatingCartTab />
      <CartDrawer />
    </>
  );
}
