import { useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { KpiCard } from "@/components/ui/KpiCard";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { formatMinor } from "@/lib/money";
import { quotePromotion, reversePromotion } from "@/services/marketing";

export function AutomationPage() {
  const { pushToast } = useUi();
  const [subtotal, setSubtotal] = useState("5000");
  const [coupon, setCoupon] = useState("");
  const [quote, setQuote] = useState<Record<string, unknown> | null>(null);
  const [orderNumber, setOrderNumber] = useState("");
  const [reverseMinor, setReverseMinor] = useState("");
  const [confirmReverse, setConfirmReverse] = useState(false);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Growth", to: "/growth/promotions" }, { label: "Quote & Reversal" }]}
        title="Promotion quote simulator & reversal"
        description="Test M6 server-side promotion stacking and coupon validation, or reverse posted promotion discounts on cancelled orders."
      />
      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <h2 className="md:col-span-3 text-sm font-semibold">Live promotion quote simulator</h2>
        <Input
          label="Subtotal (BDT)"
          value={subtotal}
          onChange={(e) => setSubtotal(e.target.value)}
        />
        <Input label="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value)} />
        <div className="flex items-end">
          <Button
            className="w-full"
            onClick={() =>
              void quotePromotion({
                subtotal_amount_minor: Math.round(Number(subtotal || 0) * 100),
                coupon_code: coupon || undefined,
              })
                .then((res) => {
                  setQuote(res.data);
                  pushToast({ title: "Quote computed", tone: "success" });
                })
                .catch((err) =>
                  pushToast({ title: "Quote failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Run server quote
          </Button>
        </div>
        {quote ? (
          <div className="md:col-span-3 grid gap-3 sm:grid-cols-4">
            <KpiCard
              label="Subtotal"
              value={formatMinor(Number(quote.subtotal_amount_minor ?? Math.round(Number(subtotal || 0) * 100)))}
            />
            <KpiCard
              label="Discount"
              value={formatMinor(Number(quote.discount_amount_minor ?? quote.total_discount_minor ?? 0))}
            />
            <KpiCard
              label="Net total"
              value={formatMinor(
                Number(
                  quote.final_amount_minor ??
                    quote.payable_amount_minor ??
                    Number(quote.subtotal_amount_minor ?? 0) - Number(quote.discount_amount_minor ?? 0),
                ),
              )}
            />
            <KpiCard
              label="Applied coupon"
              value={String(quote.coupon_code ?? (coupon || "None"))}
            />
          </div>
        ) : null}
      </div>

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <h2 className="md:col-span-3 text-sm font-semibold">Reverse promotion discount</h2>
        <Input
          label="Order number"
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
        />
        <Input
          label="Reverse amount (minor)"
          type="number"
          value={reverseMinor}
          onChange={(e) => setReverseMinor(e.target.value)}
        />
        <div className="flex items-end">
          <Button
            variant="danger"
            className="w-full"
            disabled={!orderNumber || !reverseMinor}
            onClick={() => setConfirmReverse(true)}
          >
            Reverse promotion
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReverse}
        title="Reverse promotion credit?"
        message={`Reverse ${formatMinor(Number(reverseMinor || 0))} on order ${orderNumber}? This posts an irreversible ledger reversal.`}
        confirmLabel="Reverse"
        danger
        onCancel={() => setConfirmReverse(false)}
        onConfirm={() => {
          setConfirmReverse(false);
          void reversePromotion(orderNumber, Number(reverseMinor))
            .then(() => pushToast({ title: "Promotion reversed", tone: "success" }))
            .catch((err) =>
              pushToast({ title: "Reverse failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
