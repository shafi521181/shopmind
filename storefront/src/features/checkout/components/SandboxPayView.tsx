"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ApiError } from "@/lib/api-client";
import { readPlacedOrder } from "@/services/live/order-session";
import { liveCompleteSandboxPayment } from "@/services/live/payments-api";

export function SandboxPayView() {
  const router = useRouter();
  const params = useSearchParams();
  const attempt = params.get("attempt") || "";
  const mode = params.get("mode") || "sandbox";
  const order = useMemo(() => readPlacedOrder(), []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function finish(result: "success" | "fail" | "cancel" | "pending") {
    if (!attempt || busy) return;
    setBusy(true);
    setError(null);
    try {
      await liveCompleteSandboxPayment(attempt, {
        result,
        guest_access_token: order?.guest_access_token ?? null,
      });
      const paymentHint = result === "success" ? "success" : result === "fail" ? "failed" : result === "cancel" ? "cancelled" : "pending";
      const orderNumber = order?.order_number;
      router.replace(
        orderNumber
          ? `/orders/confirmation?order=${encodeURIComponent(orderNumber)}&payment=${paymentHint}`
          : `/orders/confirmation?payment=${paymentHint}`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Sandbox completion failed.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-lg space-y-4 px-4 py-10">
      <p className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 inline-block">
        SANDBOX — not a real payment
      </p>
      <h1 className="font-serif text-3xl">Simulate gateway result</h1>
      <p className="text-sm text-on-surface-variant">
        Mode: {mode}. Attempt: {attempt || "missing"}. Completing here calls the server sandbox endpoint; it does not
        invent a live capture for SSLCommerz/bKash.
      </p>
      {order?.order_number ? (
        <p className="text-sm">
          Order <strong>{order.order_number}</strong>
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      ) : null}
      <div className="grid gap-2">
        <button
          type="button"
          disabled={!attempt || busy}
          onClick={() => void finish("success")}
          className="h-11 rounded-full bg-primary text-white disabled:opacity-50"
        >
          Simulate success
        </button>
        <button
          type="button"
          disabled={!attempt || busy}
          onClick={() => void finish("fail")}
          className="h-11 rounded-full border disabled:opacity-50"
        >
          Simulate failure
        </button>
        <button
          type="button"
          disabled={!attempt || busy}
          onClick={() => void finish("cancel")}
          className="h-11 rounded-full border disabled:opacity-50"
        >
          Simulate cancel
        </button>
        <button
          type="button"
          disabled={!attempt || busy}
          onClick={() => void finish("pending")}
          className="h-11 rounded-full border disabled:opacity-50"
        >
          Leave pending
        </button>
      </div>
      <Link href="/orders/confirmation?payment=pending" className="text-sm text-primary">
        Skip to confirmation (still unpaid)
      </Link>
    </main>
  );
}
