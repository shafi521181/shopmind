import type { ConciergeMessage } from "./types";

const KEY = "shopmind.ai.concierge.v1";

type StoredSession = {
  token: string;
  owner: string;
  messages?: ConciergeMessage[];
};

function readStored(owner: string): StoredSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed?.token || parsed.owner !== owner) {
      window.localStorage.removeItem(KEY);
      return null;
    }
    return parsed;
  } catch {
    window.localStorage.removeItem(KEY);
    return null;
  }
}

export function readConciergeToken(owner: string): string | null {
  return readStored(owner)?.token ?? null;
}

export function readConciergeMessages(owner: string): ConciergeMessage[] {
  const stored = readStored(owner);
  return Array.isArray(stored?.messages) ? stored.messages : [];
}

export function writeConciergeSession(owner: string, token: string, messages: ConciergeMessage[]): void {
  if (typeof window === "undefined") return;
  const payload: StoredSession = { token, owner, messages };
  window.localStorage.setItem(KEY, JSON.stringify(payload));
}

export function clearConciergeToken(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
}
