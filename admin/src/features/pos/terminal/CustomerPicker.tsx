import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { searchPosCustomers, type PosCustomer } from "@/services/pos";
import { apiErrorText } from "./posUtils";

export function CustomerPicker({
  customer,
  disabled,
  onSelect,
}: {
  customer: PosCustomer | null;
  disabled?: boolean;
  onSelect: (customer: PosCustomer | null) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const debounced = useDebouncedValue(term.trim(), 300);
  const [results, setResults] = useState<PosCustomer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || debounced.length < 2) return;
    let active = true;
    void Promise.resolve()
      .then(async () => {
        setLoading(true);
        setError(null);
        const res = await searchPosCustomers(debounced);
        if (active) setResults(res.data);
      })
      .catch((err) => {
        if (active) setError(apiErrorText(err, "Customer search failed"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, debounced]);

  if (!open) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] bg-[var(--color-surface-low)] px-3 py-2">
        <div className="min-w-0 text-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Customer</p>
          {customer ? (
            <p className="truncate font-semibold" title={customer.name}>
              {customer.name}
              <span className="ml-1.5 text-xs font-normal text-muted">
                {customer.phone_masked ?? customer.email_masked ?? ""}
              </span>
            </p>
          ) : (
            <p className="font-semibold">Walk-in customer</p>
          )}
        </div>
        <div className="flex shrink-0 gap-1">
          {customer ? (
            <Button size="sm" variant="ghost" disabled={disabled} onClick={() => void onSelect(null)}>
              Walk-in
            </Button>
          ) : null}
          <Button size="sm" variant="secondary" disabled={disabled} onClick={() => setOpen(true)}>
            {customer ? "Change" : "Find customer"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-[var(--radius-md)] border border-[var(--color-border)] p-2">
      <div className="flex gap-2">
        <label htmlFor="pos-customer-search" className="sr-only">
          Search customers
        </label>
        <input
          id="pos-customer-search"
          autoFocus
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
          placeholder="Name, email or phone (min 2 chars)"
          className="min-w-0 flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] px-2.5 py-1.5 text-sm"
        />
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
      {error ? <p className="text-xs text-[var(--color-danger)]">{error}</p> : null}
      {debounced.length >= 2 ? (
        <ul className="max-h-40 divide-y divide-[var(--color-border)] overflow-y-auto" aria-busy={loading}>
          {results.length === 0 && !loading ? (
            <li className="px-2 py-2 text-xs text-muted">No matching active customers.</li>
          ) : null}
          {results.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className="w-full px-2 py-1.5 text-left text-sm hover:bg-[var(--color-surface-low)]"
                onClick={() => {
                  void onSelect(c).then(() => {
                    setOpen(false);
                    setTerm("");
                  });
                }}
              >
                <span className="font-medium">{c.name}</span>
                <span className="ml-2 text-xs text-muted">{[c.phone_masked, c.email_masked].filter(Boolean).join(" · ")}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-[11px] text-muted">
        Walk-in sales need no account. New customer accounts are created by the customer through storefront registration.
      </p>
    </div>
  );
}
