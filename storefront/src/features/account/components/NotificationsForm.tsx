"use client";

import { useState } from "react";
import { useAuth } from "@/providers/AuthProvider";
import {
  getNotificationPreferences,
  saveNotificationPreferences,
} from "@/services/account";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { useToast } from "@/components/ui/Toast";

export function NotificationsForm() {
  const { user } = useAuth();
  const { push } = useToast();
  const initial = user ? getNotificationPreferences(user.id) : null;
  const [prefs, setPrefs] = useState(initial);

  if (!user || !prefs) return null;

  return (
    <form
      className="max-w-lg space-y-4 rounded-2xl border border-border bg-white p-5"
      onSubmit={(e) => {
        e.preventDefault();
        saveNotificationPreferences(user.id, prefs);
        push({ title: "Preferences saved", tone: "success" });
      }}
    >
      <Checkbox
        label="Order updates"
        checked={prefs.orderUpdates}
        onChange={(e) => setPrefs((p) => p && { ...p, orderUpdates: e.target.checked })}
      />
      <Checkbox
        label="Promotions"
        checked={prefs.promotions}
        onChange={(e) => setPrefs((p) => p && { ...p, promotions: e.target.checked })}
      />
      <Checkbox
        label="Wishlist alerts"
        checked={prefs.wishlistAlerts}
        onChange={(e) => setPrefs((p) => p && { ...p, wishlistAlerts: e.target.checked })}
      />
      <Checkbox
        label="Allow recently viewed personalization"
        checked={prefs.recentlyViewedConsent}
        onChange={(e) =>
          setPrefs((p) => p && { ...p, recentlyViewedConsent: e.target.checked })
        }
      />
      <Button type="submit">Save preferences</Button>
    </form>
  );
}
