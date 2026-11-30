import type { BdAddress } from "@/types/checkout";

export type AccountProfile = {
  userId: string;
  name: string;
  email: string;
  phone?: string;
};

export type SavedAddress = BdAddress & {
  id: string;
  label: string;
  isDefault?: boolean;
};

export type NotificationPreferences = {
  orderUpdates: boolean;
  promotions: boolean;
  wishlistAlerts: boolean;
  /** Required before recently-viewed personalization */
  recentlyViewedConsent: boolean;
};

export type SecuritySettings = {
  lastPasswordChangeAt?: string;
  sessionsNote: string;
};

export type AccountNavItem = {
  id: string;
  label: string;
  href: string;
};
