import type { Metadata } from "next";
import { CmsEditorialBand } from "@/cms/CmsEditorialBand";
import { CheckoutDesignView } from "@/features/checkout/components/CheckoutDesignView";
import { LiveCheckoutView } from "@/features/checkout/components/LiveCheckoutView";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Guest-friendly checkout. Payments are not processed in the browser.",
  robots: { index: false, follow: false },
};

/**
 * Design/06.Checkout.html — checkout body Design parity.
 * Optional informational banner only — totals/payments remain strictly backend-owned.
 */
export default function CheckoutPage() {
  return (
    <>
      <CmsEditorialBand slug="checkout-info-banner" />
      {checkoutFixturesEnabled() ? <CheckoutDesignView /> : <LiveCheckoutView />}
    </>
  );
}
