import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderConfirmationDesignView } from "@/features/checkout/components/OrderConfirmationDesignView";
import { LiveOrderConfirmation } from "@/features/checkout/components/LiveOrderConfirmation";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";

export const metadata: Metadata = {
  title: "Order Confirmation",
  description:
    "Thank you — ShopMind atelier order confirmation with white-glove dispatch roadmap.",
  robots: { index: false, follow: false },
};

/**
 * Design/order_confirmation.html — confirmation body Design parity
 * (header/footer come from StorefrontShell).
 */
export default function OrderConfirmationPage() {
  if (!checkoutFixturesEnabled()) {
    return (
      <Suspense fallback={<main className="p-8">Loading confirmation…</main>}>
        <LiveOrderConfirmation />
      </Suspense>
    );
  }
  return <OrderConfirmationDesignView />;
}
