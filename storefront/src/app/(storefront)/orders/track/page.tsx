import type { Metadata } from "next";
import { TrackPageBody } from "@/features/orders/components/TrackPageBody";

export const metadata: Metadata = {
  title: "Track your order",
  robots: { index: false, follow: false },
};

/**
 * Design/Order tracking.html — tracking body Design parity
 * (header/footer come from StorefrontShell).
 */
export default function OrderTrackPage() {
  return <TrackPageBody />;
}
