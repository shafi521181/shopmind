const STORAGE_KEY = "shopmind.tracking.consent.v1";

export type TrackingConsent = {
  analytics: boolean;
  advertising: boolean;
  decidedAt: string | null;
};

export const DEFAULT_CONSENT: TrackingConsent = {
  analytics: false,
  advertising: false,
  decidedAt: null,
};

export function readTrackingConsent(): TrackingConsent {
  if (typeof window === "undefined") return { ...DEFAULT_CONSENT };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CONSENT };
    const parsed = JSON.parse(raw) as Partial<TrackingConsent>;
    return {
      analytics: Boolean(parsed.analytics),
      advertising: Boolean(parsed.advertising),
      decidedAt: typeof parsed.decidedAt === "string" ? parsed.decidedAt : null,
    };
  } catch {
    return { ...DEFAULT_CONSENT };
  }
}

export function writeTrackingConsent(next: Omit<TrackingConsent, "decidedAt"> & { decidedAt?: string | null }): TrackingConsent {
  const value: TrackingConsent = {
    analytics: Boolean(next.analytics),
    advertising: Boolean(next.advertising),
    decidedAt: next.decidedAt ?? new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  }
  return value;
}

export function hasDecidedConsent(consent: TrackingConsent): boolean {
  return Boolean(consent.decidedAt);
}
