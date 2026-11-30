"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api-client";
import { liveGetAccount, liveUpdateAccount } from "@/services/live/account-api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { clearLiveAccountCache } from "@/features/account/use-storefront-session";

export function LiveProfileForm() {
  const { push } = useToast();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    liveGetAccount()
      .then((account) => {
        if (cancelled) return;
        setName(account.name ?? "");
        setPhone(account.phone ?? "");
        setEmail(account.email ?? "");
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Profile could not be loaded.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <p className="text-gray">Loading profile…</p>;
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
        const trimmed = name.trim();
        if (trimmed.length < 2) {
          push({ title: "Enter your name", tone: "error" });
          return;
        }
        setSaving(true);
        void liveUpdateAccount({ name: trimmed, phone: phone.trim() || null })
          .then((account) => {
            setName(account.name);
            setPhone(account.phone ?? "");
            clearLiveAccountCache();
            push({ title: "Profile saved", tone: "success" });
          })
          .catch((err: unknown) => {
            push({
              title: "Couldn’t save profile",
              description: err instanceof ApiError ? err.message : "Try again.",
              tone: "error",
            });
          })
          .finally(() => setSaving(false));
      }}
    >
      <Input label="Email" name="email" value={email} disabled hint="Email changes require backend verification." />
      <Input
        label="Name"
        name="name"
        value={name}
        required
        onChange={(e) => setName(e.target.value)}
      />
      <Input
        label="Phone"
        name="tel"
        type="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
      />
      <Button type="submit" disabled={saving}>
        {saving ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}
