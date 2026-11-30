import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import type { Company } from "@/services/b2b";

export type CompanyFormPayload = {
  name: string;
  tax_id: string | null;
  billing_email: string | null;
  payment_terms_days: number;
  status?: string;
  currency_code: string;
};

export function CompanyForm({
  mode,
  initial,
  busy = false,
  onSubmit,
  onCancel,
}: {
  mode: "create" | "edit";
  initial?: Company | null;
  busy?: boolean;
  onSubmit: (payload: CompanyFormPayload) => Promise<void> | void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [taxId, setTaxId] = useState(initial?.tax_id ?? "");
  const [billingEmail, setBillingEmail] = useState(initial?.billing_email ?? "");
  const [paymentTermsDays, setPaymentTermsDays] = useState(
    String(initial?.payment_terms_days ?? 30),
  );
  const [status, setStatus] = useState(initial?.status ?? "active");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Company name is required.");
      return;
    }
    setError(null);
    await onSubmit({
      name: name.trim(),
      tax_id: taxId.trim() || null,
      billing_email: billingEmail.trim() || null,
      payment_terms_days: Math.max(0, Number(paymentTermsDays || 0)),
      ...(mode === "edit" ? { status } : {}),
      currency_code: initial?.currency_code ?? "BDT",
    });
  }

  return (
    <form className="grid gap-3 md:grid-cols-2" onSubmit={(e) => void handleSubmit(e)}>
      {error ? (
        <p role="alert" className="rounded bg-red-50 px-3 py-2 text-xs text-red-700 md:col-span-2">
          {error}
        </p>
      ) : null}
      <Input label="Company name *" value={name} onChange={(e) => setName(e.target.value)} />
      <Input label="Tax ID" value={taxId} onChange={(e) => setTaxId(e.target.value)} />
      <Input
        label="Billing email"
        type="email"
        value={billingEmail}
        onChange={(e) => setBillingEmail(e.target.value)}
      />
      <Input
        label="Payment terms (days)"
        type="number"
        min={0}
        value={paymentTermsDays}
        onChange={(e) => setPaymentTermsDays(e.target.value)}
      />
      {mode === "edit" ? (
        <Select label="Account status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="closed">Closed</option>
        </Select>
      ) : null}
      <div className="flex items-end gap-2 md:col-span-2">
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={busy || !name.trim()}>
          {mode === "create" ? "Create account" : "Save company"}
        </Button>
      </div>
    </form>
  );
}
