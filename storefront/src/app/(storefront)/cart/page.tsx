import type { Metadata } from "next";
import { CmsEditorialBand } from "@/cms/CmsEditorialBand";
import { CartDesignView } from "@/features/cart/components/CartDesignView";
import { LiveCartView } from "@/features/cart/components/LiveCartView";
import { cartDesignFixture } from "@/data/fixtures/cart-design";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";

export const metadata: Metadata = {
  title: "Shopping Bag",
  description: cartDesignFixture.title,
  robots: { index: false, follow: false },
};

/**
 * Design/05. Shopping Cart.html — cart body Design parity.
 * Optional CMS informational banner never alters totals/stock/pricing.
 */
export default function CartPage() {
  return (
    <>
      <CmsEditorialBand slug="cart-info-banner" />
      {checkoutFixturesEnabled() ? <CartDesignView /> : <LiveCartView />}
    </>
  );
}
