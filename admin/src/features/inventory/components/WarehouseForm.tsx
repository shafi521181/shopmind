import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import type { Warehouse } from "@/services/inventory";

export type WarehouseFormPayload = {
  code?: string;
  name: string;
  status: string;
  division: string | null;
  district: string | null;
  address: string | null;
  phone: string | null;
  is_default: boolean;
};

export function WarehouseForm({
  mode,
  initial,
  busy = false,
  onSubmit,
  onCancel,
}: {
  mode: "create" | "edit";
  initial?: Warehouse | null;
  busy?: boolean;
  onSubmit: (payload: WarehouseFormPayload) => Promise<void> | void;
  onCancel?: () => void;
}) {
  const [code, setCode] = useState(initial?.code ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [status, setStatus] = useState(initial?.status ?? "active");
  const [division, setDivision] = useState(initial?.division ?? "");
  const [district, setDistrict] = useState(initial?.district ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [isDefault, setIsDefault] = useState(Boolean(initial?.is_default));
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Warehouse name is required.");
      return;
    }
    setError(null);
    await onSubmit({
      ...(mode === "create" && code.trim() ? { code: code.trim() } : {}),
      name: name.trim(),
      status,
      division: division.trim() || null,
      district: district.trim() || null,
      address: address.trim() || null,
      phone: phone.trim() || null,
      is_default: isDefault,
    });
  }

  return (
    <form className="space-y-3" onSubmit={(e) => void handleSubmit(e)}>
      {error ? (
        <p role="alert" className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}
      <Input
        label="Code"
        hint={mode === "create" ? "Auto-generated uppercase if blank" : "Immutable warehouse code"}
        value={code}
        disabled={mode === "edit"}
        onChange={(e) => setCode(e.target.value)}
      />
      <Input label="Name *" value={name} onChange={(e) => setName(e.target.value)} />
      <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
      </Select>
      <Input label="Division" value={division} onChange={(e) => setDivision(e.target.value)} />
      <Input label="District" value={district} onChange={(e) => setDistrict(e.target.value)} />
      <Input label="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
      <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
        Default warehouse
      </label>
      <div className="flex gap-2 pt-2">
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={busy || !name.trim()}>
          {mode === "create" ? "Create warehouse" : "Save warehouse"}
        </Button>
      </div>
    </form>
  );
}
