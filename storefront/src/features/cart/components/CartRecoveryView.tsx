"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ApiError, getCartToken } from "@/lib/api-client";
import { formatMoney } from "@/lib/format-money";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";
import { useLiveCart } from "@/providers/LiveCartProvider";
import { useCurrency } from "@/providers/CurrencyProvider";
import {
  classifyRecoveryError,
  recoveryErrorCopy,
  type RecoveryFailureCode,
  type RecoveryUiPhase,
} from "@/features/cart/recovery/recovery-states";
import { liveGetCart, liveRecoverCart, type CartRecoveryResult } from "@/services/live/cart-api";

export function CartRecoveryView() {
  const search = useSearchParams();
  const token = (search.get("token") ?? "").trim();
  const { refresh, enabled } = useLiveCart();
  const { displayMoney, currency } = useCurrency();

  const [phase, setPhase] = useState<RecoveryUiPhase>("loading");
  const [errorCode, setErrorCode] = useState<RecoveryFailureCode>("unknown");
  const [result, setResult] = useState<CartRecoveryResult | null>(null);
  const [busy, setBusy] = useState(false);

  function money(minor: number) {
    const settlement = formatMoney({ amount: minor / 100, currency: "BDT" });
    if (currency === "BDT") return settlement;
    const shown = displayMoney(minor / 100, "BDT");
    if (!shown.estimated) return settlement;
    return `${formatMoney({ amount: shown.amount, currency: shown.currency, estimated: true })} (est.)`;
  }

  const applySuccess = useCallback(
    async (data: CartRecoveryResult) => {
      setResult(data);
      setPhase(data.partial ? "partial" : "success");
      window.dispatchEvent(new Event("shopmind:cart-refresh"));
      if (enabled) {
        try {
          await refresh();
        } catch {
          // Bag is already restored server-side; refresh is best-effort.
        }
      }
    },
    [enabled, refresh],
  );

  const runRecover = useCallback(
    async (merge: boolean) => {
      setBusy(true);
      setPhase("loading");
      try {
        const data = await liveRecoverCart(token, merge);
        await applySuccess(data);
      } catch (err) {
        const apiErr = err instanceof ApiError ? err : null;
        const code = classifyRecoveryError(apiErr?.code, apiErr?.status);
        setErrorCode(code === "unknown" && apiErr?.status === 422 ? "recovery_cart_empty" : code);
        if (apiErr?.code === "recovery_cart_empty") {
          setPhase("empty");
        } else {
          setPhase("error");
        }
      } finally {
        setBusy(false);
      }
    },
    [applySuccess, token],
  );

  useEffect(() => {
    if (checkoutFixturesEnabled()) {
      setPhase("error");
      setErrorCode("unknown");
      return;
    }
    if (!token || token.length < 32) {
      setPhase("error");
      setErrorCode("missing_token");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const existing = getCartToken();
        if (existing) {
          const cart = await liveGetCart();
          const count = (cart.items ?? []).reduce((sum, i) => sum + i.quantity, 0);
          if (!cancelled && count > 0) {
            setPhase("confirm_merge");
            return;
          }
        }
        if (!cancelled) await runRecover(true);
      } catch {
        if (!cancelled) await runRecover(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [runRecover, token]);

  const err = recoveryErrorCopy(errorCode);
  const items = result?.cart.items ?? [];
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <main className="relative min-h-[70vh] w-full overflow-hidden bg-surface">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-surface to-surface"
      />
      <div className="relative mx-auto w-full max-w-[720px] px-4 py-12 lg:px-8 lg:py-16">
        <p className="text-sm text-on-surface-variant">ShopMind / Cart recovery</p>
        <h1 className="mt-2 font-serif text-4xl text-on-surface md:text-5xl">Welcome back</h1>
        <p className="mt-3 max-w-xl text-on-surface-variant">
          We saved your bag. Restore it securely — prices and availability are checked against the live
          catalog before checkout.
        </p>

        {phase === "loading" ? (
          <div className="mt-10 rounded-2xl bg-white/80 p-8 shadow-sm ring-1 ring-black/5 backdrop-blur">
            <p className="text-on-surface">Restoring your bag…</p>
          </div>
        ) : null}

        {phase === "confirm_merge" ? (
          <div className="mt-10 space-y-4 rounded-2xl bg-white p-8 shadow-sm ring-1 ring-black/5">
            <h2 className="font-serif text-2xl text-on-surface">You already have items in your bag</h2>
            <p className="text-sm text-on-surface-variant">
              Restoring will merge recovered items into your current bag. Your checkout still uses live
              prices and stock rules — nothing bypasses validation.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void runRecover(true)}
                className="inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                Merge & restore
              </button>
              <Link
                href="/cart"
                className="inline-flex rounded-full bg-surface-container-high px-6 py-3 text-sm font-semibold text-on-surface"
              >
                Keep current bag
              </Link>
            </div>
          </div>
        ) : null}

        {phase === "success" || phase === "partial" ? (
          <div className="mt-10 space-y-6 rounded-2xl bg-white p-8 shadow-sm ring-1 ring-black/5">
            <div>
              <h2 className="font-serif text-2xl text-on-surface">
                {phase === "partial" ? "Bag restored with updates" : "Bag restored"}
              </h2>
              <p className="mt-2 text-sm text-on-surface-variant">
                {itemCount} item{itemCount === 1 ? "" : "s"} ready. Continue when you are ready — payment
                and shipping still run through normal checkout.
              </p>
            </div>

            {phase === "partial" ? (
              <ul className="space-y-1 rounded-xl bg-surface-container-low px-4 py-3 text-sm text-on-surface-variant">
                {(result?.removed ?? []).map((row, i) => (
                  <li key={`rm-${i}`}>
                    Removed {row.sku ?? "item"} ({row.reason.replace(/_/g, " ")})
                  </li>
                ))}
                {(result?.adjusted ?? []).map((row, i) => (
                  <li key={`adj-${i}`}>
                    Adjusted {row.sku ?? "item"}: {row.from} → {row.to} ({row.reason})
                  </li>
                ))}
                {(result?.warnings ?? []).slice(0, 4).map((w, i) => (
                  <li key={`w-${i}`}>{w}</li>
                ))}
              </ul>
            ) : null}

            <ul className="divide-y divide-black/5">
              {items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <p className="font-medium text-on-surface">
                      {item.product_name ?? item.name ?? item.sku ?? "Item"}
                    </p>
                    <p className="text-sm text-on-surface-variant">Qty {item.quantity}</p>
                  </div>
                  <p className="tabular-nums text-sm font-semibold text-on-surface">
                    {money(item.line_total_amount_minor)}
                  </p>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between border-t border-black/5 pt-4">
              <span className="text-sm text-on-surface-variant">Subtotal</span>
              <span className="font-semibold tabular-nums">
                {money(result?.cart.totals.subtotal_amount_minor ?? 0)}
              </span>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/checkout"
                className="inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white"
              >
                Continue to checkout
              </Link>
              <Link
                href="/cart"
                className="inline-flex rounded-full bg-surface-container-high px-6 py-3 text-sm font-semibold text-on-surface"
              >
                Review bag
              </Link>
            </div>
          </div>
        ) : null}

        {phase === "empty" || phase === "error" ? (
          <div className="mt-10 space-y-4 rounded-2xl bg-white p-8 shadow-sm ring-1 ring-black/5">
            <h2 className="font-serif text-2xl text-on-surface">{err.title}</h2>
            <p className="text-sm text-on-surface-variant">{err.body}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/shop"
                className="inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white"
              >
                Browse the shop
              </Link>
              <Link
                href="/cart"
                className="inline-flex rounded-full bg-surface-container-high px-6 py-3 text-sm font-semibold text-on-surface"
              >
                Open bag
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
