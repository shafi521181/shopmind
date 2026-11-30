"use client";

import { useEffect } from "react";
import { useAuth } from "@/providers/AuthProvider";
import {
  getNotificationPreferences,
  recordRecentlyViewed,
} from "@/services/account";

export function RecentlyViewedTracker({ productId }: { productId: string }) {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    const prefs = getNotificationPreferences(user.id);
    recordRecentlyViewed(user.id, productId, prefs.recentlyViewedConsent);
  }, [productId, user]);

  return null;
}
