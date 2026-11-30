"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";
import { useAuth } from "@/providers/AuthProvider";
import { liveLogout, liveMe, type LiveAuthUser } from "@/services/live/auth-api";

let liveAccountRequest: Promise<LiveAuthUser | null> | null = null;

function loadLiveAccount(): Promise<LiveAuthUser | null> {
  if (!liveAccountRequest) {
    liveAccountRequest = liveMe()
      .then((response) => response.data)
      .catch(() => null)
      .then((account) => {
        if (!account) liveAccountRequest = null;
        return account;
      });
  }
  return liveAccountRequest;
}

export function clearLiveAccountCache(): void {
  liveAccountRequest = null;
}

export type StorefrontAccountUser = {
  name: string;
  email: string;
  type: string;
};

export function useStorefrontSession() {
  const fixtures = checkoutFixturesEnabled();
  const auth = useAuth();
  const [liveUser, setLiveUser] = useState<LiveAuthUser | null>(null);
  const [liveReady, setLiveReady] = useState(false);

  useEffect(() => {
    if (fixtures) return;
    let cancelled = false;
    loadLiveAccount()
      .then((account) => {
        if (!cancelled) setLiveUser(account);
      })
      .finally(() => {
        if (!cancelled) setLiveReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [fixtures]);

  const logout = useCallback(async () => {
    if (fixtures) {
      auth.logout();
      return;
    }
    try {
      await liveLogout();
    } catch {
      // The session is already gone.
    }
    clearLiveAccountCache();
    setLiveUser(null);
    window.location.href = "/login";
  }, [auth, fixtures]);

  const fixtureUser = useMemo<StorefrontAccountUser | null>(
    () => (auth.user ? { name: auth.user.name, email: auth.user.email, type: "customer" } : null),
    [auth.user],
  );
  const liveAccount = useMemo<StorefrontAccountUser | null>(
    () => (liveUser ? { name: liveUser.name, email: liveUser.email, type: liveUser.type ?? "customer" } : null),
    [liveUser],
  );

  if (fixtures) {
    return {
      ready: auth.hydrated,
      live: false,
      sessionExpired: auth.sessionExpired,
      user: fixtureUser,
      logout,
    };
  }

  return { ready: liveReady, live: true, sessionExpired: false, user: liveAccount, logout };
}
