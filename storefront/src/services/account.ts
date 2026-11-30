import {
  ACCOUNT_ADDRESSES_KEY,
  ACCOUNT_PREFS_KEY,
  ACCOUNT_PROFILE_KEY,
  loyaltySummariesEnabled,
  RECENTLY_VIEWED_KEY,
} from "@/config/auth";
import type {
  AccountProfile,
  NotificationPreferences,
  SavedAddress,
  SecuritySettings,
} from "@/types/account";
import { ORDERS_STORAGE_KEY } from "@/config/checkout";
import type { OrderRecord } from "@/types/checkout";
import { fixtureProducts } from "@/data/fixtures/catalog";

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getAccountProfile(userId: string, fallback: AccountProfile): AccountProfile {
  const map = readJson<Record<string, AccountProfile>>(ACCOUNT_PROFILE_KEY, {});
  return map[userId] ?? fallback;
}

export function saveAccountProfile(profile: AccountProfile): AccountProfile {
  const map = readJson<Record<string, AccountProfile>>(ACCOUNT_PROFILE_KEY, {});
  map[profile.userId] = profile;
  writeJson(ACCOUNT_PROFILE_KEY, map);
  return profile;
}

export function listSavedAddresses(userId: string): SavedAddress[] {
  const map = readJson<Record<string, SavedAddress[]>>(ACCOUNT_ADDRESSES_KEY, {});
  return map[userId] ?? [];
}

export function saveAddress(userId: string, address: SavedAddress): SavedAddress[] {
  const map = readJson<Record<string, SavedAddress[]>>(ACCOUNT_ADDRESSES_KEY, {});
  const list = map[userId] ?? [];
  const next = list.some((a) => a.id === address.id)
    ? list.map((a) => (a.id === address.id ? address : a))
    : [...list, address];
  const normalized = address.isDefault
    ? next.map((a) => ({ ...a, isDefault: a.id === address.id }))
    : next;
  map[userId] = normalized;
  writeJson(ACCOUNT_ADDRESSES_KEY, map);
  return normalized;
}

export function deleteAddress(userId: string, addressId: string): SavedAddress[] {
  const map = readJson<Record<string, SavedAddress[]>>(ACCOUNT_ADDRESSES_KEY, {});
  map[userId] = (map[userId] ?? []).filter((a) => a.id !== addressId);
  writeJson(ACCOUNT_ADDRESSES_KEY, map);
  return map[userId];
}

export function getNotificationPreferences(userId: string): NotificationPreferences {
  const map = readJson<Record<string, NotificationPreferences>>(ACCOUNT_PREFS_KEY, {});
  return (
    map[userId] ?? {
      orderUpdates: true,
      promotions: false,
      wishlistAlerts: true,
      recentlyViewedConsent: false,
    }
  );
}

export function saveNotificationPreferences(
  userId: string,
  prefs: NotificationPreferences,
): NotificationPreferences {
  const map = readJson<Record<string, NotificationPreferences>>(ACCOUNT_PREFS_KEY, {});
  map[userId] = prefs;
  writeJson(ACCOUNT_PREFS_KEY, map);
  return prefs;
}

export function getSecuritySettings(): SecuritySettings {
  return {
    sessionsNote:
      "Production sessions use backend httpOnly cookies (Sanctum). This fixture stores only an opaque session id in sessionStorage.",
  };
}

export function listAccountOrders(email: string): OrderRecord[] {
  const orders = readJson<OrderRecord[]>(ORDERS_STORAGE_KEY, []);
  const normalized = email.trim().toLowerCase();
  // Ownership filter — never return other customers' orders
  return orders.filter((o) => o.email === normalized);
}

export function getAccountOrder(
  email: string,
  orderIdOrRef: string,
): OrderRecord | null {
  return (
    listAccountOrders(email).find(
      (o) => o.id === orderIdOrRef || o.orderRef === orderIdOrRef,
    ) ?? null
  );
}

export function getLoyaltySummary(): {
  enabled: boolean;
  points?: number;
  referrals?: number;
  message: string;
} {
  if (!loyaltySummariesEnabled()) {
    return {
      enabled: false,
      message: "Loyalty and referral summaries appear when the backend enables them.",
    };
  }
  return {
    enabled: true,
    points: 0,
    referrals: 0,
    message: "Loyalty data is fixture-ready but empty until API-backed.",
  };
}

export function listRecentlyViewed(userId: string, consent: boolean) {
  if (!consent) return [];
  const map = readJson<Record<string, string[]>>(RECENTLY_VIEWED_KEY, {});
  const ids = map[userId] ?? [];
  return ids
    .map((id) => fixtureProducts.find((p) => p.id === id))
    .filter(Boolean)
    .slice(0, 8);
}

export function recordRecentlyViewed(userId: string, productId: string, consent: boolean) {
  if (!consent) return;
  const map = readJson<Record<string, string[]>>(RECENTLY_VIEWED_KEY, {});
  const prev = map[userId] ?? [];
  map[userId] = [productId, ...prev.filter((id) => id !== productId)].slice(0, 12);
  writeJson(RECENTLY_VIEWED_KEY, map);
}
