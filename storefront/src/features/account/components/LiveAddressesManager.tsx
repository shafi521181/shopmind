"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError } from "@/lib/api-client";
import {
  liveCreateAddress,
  liveDeleteAddress,
  liveListAddresses,
} from "@/services/live/account-api";
import {
  areasFor,
  bangladeshLocations,
  districtsFor,
} from "@/data/fixtures/bangladesh-locations";
import type { SavedAddress } from "@/types/account";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";

const emptyDraft = (): SavedAddress => ({
  id: "",
  label: "Home",
  name: "",
  phone: "",
  addressLine1: "",
  division: "Dhaka",
  district: "Dhaka",
  area: "Gulshan",
  isDefault: true,
});

export function LiveAddressesManager() {
  const { push } = useToast();
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [draft, setDraft] = useState<SavedAddress>(emptyDraft);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    liveListAddresses()
      .then((rows) => {
        setAddresses(rows);
        setError(null);
      })
      .catch((err: unknown) => {
        setError(err instanceof ApiError ? err.message : "Addresses could not be loaded.");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const districts = useMemo(() => districtsFor(draft.division), [draft.division]);
  const areas = useMemo(
    () => areasFor(draft.division, draft.district),
    [draft.division, draft.district],
  );

  if (loading) return <p className="text-gray">Loading addresses…</p>;
  if (error) {
    return (
      <div className="rounded-2xl border border-border bg-white p-5">
        <p>{error}</p>
        <button type="button" className="mt-3 font-semibold text-ai-violet" onClick={refresh}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {addresses.length === 0 ? (
        <EmptyState title="No saved addresses" description="Add a delivery address for faster checkout." />
      ) : (
        <ul className="space-y-3">
          {addresses.map((a) => (
            <li
              key={a.id}
              className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-white p-4"
            >
              <div>
                <p className="font-semibold">
                  {a.label}
                  {a.isDefault ? " · Default" : ""}
                </p>
                <p className="text-[length:var(--text-body-md)] text-gray">
                  {a.name} · {a.phone}
                  <br />
                  {a.addressLine1}
                  <br />
                  {a.area}, {a.district}, {a.division}
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  void liveDeleteAddress(a.id)
                    .then(() => {
                      push({ title: "Address removed", tone: "success" });
                      refresh();
                    })
                    .catch((err: unknown) => {
                      push({
                        title: "Couldn’t remove address",
                        description: err instanceof ApiError ? err.message : "Try again.",
                        tone: "error",
                      });
                    });
                }}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form
        className="max-w-lg space-y-3 rounded-2xl border border-border bg-white p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.name.trim().length < 2 || draft.addressLine1.trim().length < 5) {
            push({ title: "Complete the address fields", tone: "error" });
            return;
          }
          if (!/^01[3-9]\d{8}$/.test(draft.phone.replace(/\s+/g, ""))) {
            push({ title: "Enter a valid Bangladesh mobile", tone: "error" });
            return;
          }
          setSaving(true);
          void liveCreateAddress(draft)
            .then(() => {
              setDraft(emptyDraft());
              push({ title: "Address saved", tone: "success" });
              refresh();
            })
            .catch((err: unknown) => {
              push({
                title: "Couldn’t save address",
                description: err instanceof ApiError ? err.message : "Try again.",
                tone: "error",
              });
            })
            .finally(() => setSaving(false));
        }}
      >
        <h2 className="font-semibold">Add address</h2>
        <Input
          label="Label"
          value={draft.label}
          onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))}
        />
        <Input
          label="Recipient"
          value={draft.name}
          required
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
        />
        <Input
          label="Phone"
          value={draft.phone}
          required
          onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))}
        />
        <Input
          label="Street address"
          value={draft.addressLine1}
          required
          onChange={(e) => setDraft((d) => ({ ...d, addressLine1: e.target.value }))}
        />
        <label className="block text-[length:var(--text-label-md)] font-medium">
          Division
          <select
            className="mt-1 w-full rounded-xl border border-border px-3 py-2"
            value={draft.division}
            onChange={(e) => {
              const division = e.target.value;
              const first = districtsFor(division)[0];
              setDraft((d) => ({
                ...d,
                division,
                district: first?.name ?? "",
                area: first?.areas[0] ?? "",
              }));
            }}
          >
            {bangladeshLocations.map((loc) => (
              <option key={loc.division} value={loc.division}>
                {loc.division}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[length:var(--text-label-md)] font-medium">
          District
          <select
            className="mt-1 w-full rounded-xl border border-border px-3 py-2"
            value={draft.district}
            onChange={(e) => {
              const district = e.target.value;
              setDraft((d) => ({
                ...d,
                district,
                area: areasFor(d.division, district)[0] ?? "",
              }));
            }}
          >
            {districts.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[length:var(--text-label-md)] font-medium">
          Area
          <select
            className="mt-1 w-full rounded-xl border border-border px-3 py-2"
            value={draft.area}
            onChange={(e) => setDraft((d) => ({ ...d, area: e.target.value }))}
          >
            {areas.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-[length:var(--text-body-md)]">
          <input
            type="checkbox"
            checked={draft.isDefault}
            onChange={(e) => setDraft((d) => ({ ...d, isDefault: e.target.checked }))}
          />
          Default shipping address
        </label>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save address"}
        </Button>
      </form>
    </div>
  );
}
