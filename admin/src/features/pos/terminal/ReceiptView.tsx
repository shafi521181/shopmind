import { formatMinor } from "@/lib/money";
import type { PosReceipt } from "@/services/pos";

const METHOD_LABEL: Record<string, string> = {
  cash: "Cash",
  card: "Card",
  mobile_wallet: "Mobile wallet",
};

function formatWhen(iso: string, tz?: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: tz || "Asia/Dhaka",
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleString();
  }
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-2 ${strong ? "text-[13px] font-bold" : ""}`}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

/** Thermal-friendly receipt (58mm/80mm). Printing isolates this node via body.pos-printing. */
export function ReceiptView({ receipt }: { receipt: PosReceipt }) {
  const ccy = receipt.currency_code ?? "BDT";
  const fmt = (n: number | undefined) => formatMinor(n ?? 0, ccy);
  const taxPct = receipt.tax_rate_bps ? `${(receipt.tax_rate_bps / 100).toFixed(2).replace(/\.00$/, "")}%` : null;
  const width = receipt.paper_width_mm === 58 ? 58 : 80;

  return (
    <div
      className="pos-receipt rounded-[var(--radius-sm)] border border-dashed border-[var(--color-border)] p-3"
      data-testid="pos-receipt"
      data-width={width}
      style={{ ["--pos-receipt-width" as string]: `${width}mm` }}
    >
      <div className="text-center">
        <p className="text-[14px] font-bold">{receipt.store?.name ?? "ShopMind AI"}</p>
        {receipt.store?.address ? <p>{receipt.store.address}</p> : null}
        {receipt.store?.phone ? <p>Tel: {receipt.store.phone}</p> : null}
      </div>
      <hr className="my-2 border-dashed border-black/40" />
      <Row label="Receipt" value={receipt.receipt_number} />
      {receipt.order_number ? <Row label="Order" value={receipt.order_number} /> : null}
      <Row label="Date" value={formatWhen(receipt.sold_at, receipt.timezone)} />
      {receipt.register_code ? <Row label="Register" value={receipt.register_code} /> : null}
      {receipt.cashier_name ? <Row label="Cashier" value={receipt.cashier_name} /> : null}
      <Row label="Customer" value={receipt.customer_label ?? "Walk-in customer"} />
      <hr className="my-2 border-dashed border-black/40" />
      <ul className="space-y-1.5">
        {receipt.lines.map((l, i) => (
          <li key={`${l.sku}-${i}`}>
            <p className="font-semibold">{l.name}</p>
            {l.variant_label ? <p className="text-[11px]">{l.variant_label}</p> : null}
            <div className="flex justify-between gap-2">
              <span>
                {l.qty} × {fmt(l.unit_price_amount_minor)} <span className="text-[10px]">({l.sku})</span>
              </span>
              <span className="tabular-nums">{fmt(l.line_total_amount_minor)}</span>
            </div>
          </li>
        ))}
      </ul>
      <hr className="my-2 border-dashed border-black/40" />
      {receipt.subtotal_amount_minor != null ? <Row label="Subtotal" value={fmt(receipt.subtotal_amount_minor)} /> : null}
      {(receipt.discounts ?? []).map((d) => (
        <Row key={d.label} label={d.label} value={`−${fmt(d.amount_minor)}`} />
      ))}
      {receipt.tax_amount_minor != null ? (
        <Row label={taxPct ? `Tax (${taxPct})` : "Tax"} value={fmt(receipt.tax_amount_minor)} />
      ) : null}
      <Row label="TOTAL" value={fmt(receipt.total_amount_minor)} strong />
      <hr className="my-2 border-dashed border-black/40" />
      <Row label="Payment" value={METHOD_LABEL[receipt.payment_method] ?? receipt.payment_method} />
      <Row label="Status" value={(receipt.payment_status ?? "paid").toUpperCase()} />
      {receipt.amount_tendered_minor != null ? <Row label="Tendered" value={fmt(receipt.amount_tendered_minor)} /> : null}
      {receipt.change_amount_minor != null ? <Row label="Change" value={fmt(receipt.change_amount_minor)} /> : null}
      {receipt.returns && receipt.returns.length > 0 ? (
        <>
          <hr className="my-2 border-dashed border-black/40" />
          {receipt.returns.map((r) => (
            <Row
              key={r.return_ref}
              label={`${r.type === "exchange" ? "Exchange" : "Refund"} ${r.return_ref}`}
              value={`−${fmt(r.refund_amount_minor)}`}
            />
          ))}
        </>
      ) : null}
      <hr className="my-2 border-dashed border-black/40" />
      <p className="text-center text-[11px]">Thank you for shopping with us.</p>
    </div>
  );
}