import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { toMinor } from "@/lib/api-list";
import type { Supplier } from "@/services/inventory";

export type SupplierVariantAssoc = {
  product_variant_id: number;
  supplier_sku: string | null;
  unit_cost_amount_minor: number | null;
  lead_time_days: number | null;
  is_preferred: boolean;
};

export type SupplierFormPayload = {
  code?: string;
  name: string;
  status: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  payment_terms: string | null;
  internal_notes: string | null;
  variants: SupplierVariantAssoc[];
};

type VariantRowDraft = {
  product_variant_id: number;
  supplier_sku: string;
  unit_cost_major: string;
  lead_time_days: string;
  is_preferred: boolean;
};

export function SupplierForm({
  mode,
  initial,
  variantList,
  busy = false,
  onSubmit,
  onCancel,
}: {
  mode: "create" | "edit";
  initial?: Supplier | null;
  variantList: Array<{ id: number; sku: string; name: string; product_name?: string | null }>;
  busy?: boolean;
  onSubmit: (payload: SupplierFormPayload) => Promise<void> | void;
  onCancel?: () => void;
}) {
  const [code, setCode] = useState(initial?.code ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [status, setStatus] = useState(initial?.status ?? "active");
  const [contactName, setContactName] = useState(initial?.contact_name ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [paymentTerms, setPaymentTerms] = useState(initial?.payment_terms ?? "");
  const [internalNotes, setInternalNotes] = useState(initial?.internal_notes ?? "");
  const [assocRows, setAssocRows] = useState<VariantRowDraft[]>(() =>
    (initial?.variants ?? []).map((v) => ({
      product_variant_id: v.id,
      supplier_sku: v.pivot?.supplier_sku ?? "",
      unit_cost_major:
        v.pivot?.unit_cost_amount_minor != null ? String(v.pivot.unit_cost_amount_minor / 100) : "",
      lead_time_days: v.pivot?.lead_time_days != null ? String(v.pivot.lead_time_days) : "",
      is_preferred: Boolean(v.pivot?.is_preferred),
    })),
  );
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Supplier name is required.");
      return;
    }
    setError(null);
    await onSubmit({
      ...(mode === "create" && code.trim() ? { code: code.trim() } : {}),
      name: name.trim(),
      status,
      contact_name: contactName.trim() || null,
      email: email.trim() || null,
      phone: phone.trim() || null,
      address: address.trim() || null,
      payment_terms: paymentTerms.trim() || null,
      internal_notes: internalNotes.trim() || null,
      variants: assocRows.map((r) => ({
        product_variant_id: r.product_variant_id,
        supplier_sku: r.supplier_sku.trim() || null,
        unit_cost_amount_minor: r.unit_cost_major ? toMinor(r.unit_cost_major) : null,
        lead_time_days: r.lead_time_days ? Number(r.lead_time_days) : null,
        is_preferred: r.is_preferred,
      })),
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
        hint={mode === "create" ? "Auto-generated uppercase if blank" : "Immutable supplier code"}
        value={code}
        disabled={mode === "edit"}
        onChange={(e) => setCode(e.target.value)}
      />
      <Input label="Name *" value={name} onChange={(e) => setName(e.target.value)} />
      <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
      </Select>
      <Input label="Contact person" value={contactName} onChange={(e) => setContactName(e.target.value)} />
      <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <Input label="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
      <Input
        label="Payment terms"
        value={paymentTerms}
        onChange={(e) => setPaymentTerms(e.target.value)}
        placeholder="e.g. Net 30"
      />
      <label className="block text-sm">
        <span className="mb-1 block text-xs font-semibold text-muted">Internal notes</span>
        <textarea
          className="min-h-20 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-sm"
          value={internalNotes}
          onChange={(e) => setInternalNotes(e.target.value)}
        />
      </label>

      <div className="space-y-2 border-t border-[var(--color-border)] pt-3">
        <div className="flex items-center justify-between text-xs font-semibold uppercase text-muted">
          <span>Supplied variants ({assocRows.length})</span>
          <Button
            type="button"
            variant="secondary"
            className="!px-2 !py-0.5 text-xs"
            onClick={() => {
              const first = variantList[0];
              if (!first) return;
              setAssocRows([
                ...assocRows,
                {
                  product_variant_id: first.id,
                  supplier_sku: "",
                  unit_cost_major: "",
                  lead_time_days: "",
                  is_preferred: false,
                },
              ]);
            }}
          >
            + Link variant
          </Button>
        </div>
        {assocRows.map((row, idx) => (
          <div key={idx} className="grid gap-2 rounded border border-[var(--color-border)] p-2 sm:grid-cols-2">
            <Select
              value={String(row.product_variant_id)}
              onChange={(e) => {
                const next = [...assocRows];
                next[idx] = { ...row, product_variant_id: Number(e.target.value) };
                setAssocRows(next);
              }}
            >
              {variantList.map((v) => (
                <option key={v.id} value={String(v.id)}>
                  {v.sku} — {v.product_name ?? v.name}
                </option>
              ))}
            </Select>
            <Input
              placeholder="Supplier SKU"
              value={row.supplier_sku}
              onChange={(e) => {
                const next = [...assocRows];
                next[idx] = { ...row, supplier_sku: e.target.value };
                setAssocRows(next);
              }}
            />
            <Input
              placeholder="Unit cost (BDT)"
              value={row.unit_cost_major}
              onChange={(e) => {
                const next = [...assocRows];
                next[idx] = { ...row, unit_cost_major: e.target.value };
                setAssocRows(next);
              }}
            />
            <div className="flex items-center justify-between gap-2">
              <Input
                placeholder="Lead days"
                value={row.lead_time_days}
                onChange={(e) => {
                  const next = [...assocRows];
                  next[idx] = { ...row, lead_time_days: e.target.value };
                  setAssocRows(next);
                }}
              />
              <Button
                type="button"
                variant="ghost"
                className="text-xs text-red-600"
                onClick={() => setAssocRows(assocRows.filter((_, i) => i !== idx))}
              >
                ×
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 pt-2">
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={busy || !name.trim()}>
          {mode === "create" ? "Create supplier" : "Save supplier"}
        </Button>
      </div>
    </form>
  );
}
