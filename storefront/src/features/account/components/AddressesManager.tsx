"use client";

import { useMemo, useState } from "react";
import { useAuth } from "@/providers/AuthProvider";
import {
  deleteAddress,
  listSavedAddresses,
  saveAddress,
} from "@/services/account";
import {
  areasFor,
  bangladeshLocations,
  districtsFor,
} from "@/data/fixtures/bangladesh-locations";
import type { SavedAddress } from "@/types/account";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export function AddressesManager() {
  const { user } = useAuth();
  const [tick, setTick] = useState(0);
  const addresses = useMemo(
    () => (user ? listSavedAddresses(user.id) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, tick],
  );

  const [draft, setDraft] = useState<SavedAddress>({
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

  if (!user) return null;

  const districts = districtsFor(draft.division);
  const areas = areasFor(draft.division, draft.district);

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
                  deleteAddress(user.id, a.id);
                  setTick((t) => t + 1);
                }}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form
        className="max-w-xl space-y-3 rounded-2xl border border-border bg-white p-5"
        onSubmit={(e) => {
          e.preventDefault();
          saveAddress(user.id, {
            ...draft,
            id: draft.id || crypto.randomUUID(),
            name: draft.name || user.name,
            phone: draft.phone || user.phone || "",
          });
          setDraft({
            id: "",
            label: "Home",
            name: "",
            phone: "",
            addressLine1: "",
            division: "Dhaka",
            district: "Dhaka",
            area: "Gulshan",
            isDefault: false,
          });
          setTick((t) => t + 1);
        }}
      >
        <h2 className="text-[length:var(--text-headline-sm)] font-semibold">Add address</h2>
        <Input
          label="Label"
          value={draft.label}
          onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))}
        />
        <Input
          label="Recipient"
          value={draft.name}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
        />
        <Input
          label="Phone"
          value={draft.phone}
          onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))}
        />
        <Input
          label="Address line"
          value={draft.addressLine1}
          required
          onChange={(e) => setDraft((d) => ({ ...d, addressLine1: e.target.value }))}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="text-[length:var(--text-label-md)] font-semibold">
            Division
            <select
              className="mt-1 min-h-11 w-full rounded-full border border-border px-4"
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
              {bangladeshLocations.map((d) => (
                <option key={d.division} value={d.division}>
                  {d.division}
                </option>
              ))}
            </select>
          </label>
          <label className="text-[length:var(--text-label-md)] font-semibold">
            District
            <select
              className="mt-1 min-h-11 w-full rounded-full border border-border px-4"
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
          <label className="text-[length:var(--text-label-md)] font-semibold">
            Area
            <select
              className="mt-1 min-h-11 w-full rounded-full border border-border px-4"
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
        </div>
        <label className="inline-flex items-center gap-2 text-[length:var(--text-label-md)]">
          <input
            type="checkbox"
            checked={Boolean(draft.isDefault)}
            onChange={(e) => setDraft((d) => ({ ...d, isDefault: e.target.checked }))}
          />
          Default address
        </label>
        <Button type="submit">Save address</Button>
      </form>
    </div>
  );
}
