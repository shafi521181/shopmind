"use client";

import { checkoutFixturesEnabled } from "@/lib/integration-mode";
import { OrderTrackDesignView } from "@/features/checkout/components/OrderTrackDesignView";
import { LiveOrderTrack } from "./LiveOrderTrack";

export function TrackPageBody() {
  if (checkoutFixturesEnabled()) return <OrderTrackDesignView />;
  return <LiveOrderTrack />;
}
