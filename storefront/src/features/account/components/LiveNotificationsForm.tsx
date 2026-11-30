"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api-client";
import { liveGetConsents, liveUpdateConsent } from "@/services/live/account-api";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { useToast } from "@/components/ui/Toast";

const PURPOSES = [
  { key: "order_updates", label: "Order updates" },
  { key: "promotions", label: "Promotions" },
  { key: "wishlist_alerts", label: "Wishlist alerts" },
  { key: "recently_viewed", label: "Allow recently viewed personalization" },
] as const;

function granted(map: Record<string, unknown>, key: string): boolean {
  const row = map[key];
  if (typeof row === "boolean") return row;
  if (typeof row === "string") return row === "granted";
  if (row && typeof row === "object" && "status" in row) {
    return (row as { status?: string }).status === "granted";
  }
  return false;
}

export function LiveNotificationsForm() {
  const { push } = useToast();
  const [prefs, setPrefs] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    liveGetConsents()
      .then((map) => {
        if (cancelled) return;
        const next: Record<string, boolean> = {};
        for (const p of PURPOSES) next[p.key] = granted(map as Record<string, unknown>, p.key);
        setPrefs(next);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Preferences could not be loaded.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <p className="text-gray">Loading preferences…</p>;
  if (error) {
    return (
      <div className="rounded-2xl border border-border bg-white p-5">
        <p>{error}</p>
      </div>
    );
  }

  return (
    <form
      className="max-w-lg space-y-4 rounded-2xl border border-border bg-white p-5"
      onSubmit={(e) => {
        e.preventDefault();
        setSaving(true);
        void Promise.all(PURPOSES.map((p) => liveUpdateConsent(p.key, Boolean(prefs[p.key]))))
          .then(() => push({ title: "Preferences saved", tone: "success" }))
          .catch((err: unknown) => {
            push({
              title: "Couldn’t save preferences",
              description: err instanceof ApiError ? err.message : "Try again.",
              tone: "error",
            });
          })
          .finally(() => setSaving(false));
      }}
    >
      {PURPOSES.map((p) => (
        <Checkbox
          key={p.key}
          label={p.label}
          checked={Boolean(prefs[p.key])}
          onChange={(e) => setPrefs((prev) => ({ ...prev, [p.key]: e.target.checked }))}
        />
      ))}
      <Button type="submit" disabled={saving}>
        {saving ? "Saving…" : "Save preferences"}
      </Button>
    </form>
  );
}
