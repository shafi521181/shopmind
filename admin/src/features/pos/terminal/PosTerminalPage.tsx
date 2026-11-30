import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { formatCount, formatMinor } from "@/lib/money";
import {
  addCartLine,
  addCartVariant,
  applyCartCoupon,
  applyManualDiscount,
  checkoutCart,
  clearCart,
  getCart,
  getPaymentMethods,
  getReceipt,
  holdCart,
  listHeldCarts,
  listRegisters,
  listShifts,
  openCart,
  openShift,
  removeCartCoupon,
  removeCartLine,
  removeManualDiscount,
  resumeCart,
  setCartCustomer,
  updateCartLine,
  voidCart,
  type PosCart,
  type PosCartLine,
  type PosHeldCart,
  type PosPaymentMethod,
  type PosProductCard,
  type PosReceipt,
  type PosRegister,
  type PosSale,
  type PosShift,
} from "@/services/pos";
import { CartLineRow } from "./CartLineRow";
import { CustomerPicker } from "./CustomerPicker";
import { DiscountPanel } from "./DiscountPanel";
import { ProductBrowser, type ProductBrowserHandle } from "./ProductBrowser";
import { printReceipt } from "./printReceipt";
import { ReceiptView } from "./ReceiptView";
import { VariantPickerModal } from "./VariantPickerModal";
import {
  apiErrorCode,
  apiErrorText,
  minorToBdtInput,
  newIdempotencyKey,
  parseBdtToMinor,
  tenderSuggestions,
} from "./posUtils";

const SHIFT_KEY = "shopmind.pos.shift";
const cartKey = (shiftId: number) => `shopmind.pos.cart.${shiftId}`;

function readNumber(key: string): number | null {
  try {
    const v = window.localStorage.getItem(key);
    return v ? Number(v) || null : null;
  } catch {
    return null;
  }
}

function writeNumber(key: string, value: number | null): void {
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, String(value));
  } catch {
    /* storage unavailable — cart still lives server-side */
  }
}

export function PosTerminalPage() {
  const { pushToast } = useUi();
  const [searchParams, setSearchParams] = useSearchParams();
  const [registers, setRegisters] = useState<PosRegister[]>([]);
  const [shifts, setShifts] = useState<PosShift[]>([]);
  const [shiftId, setShiftId] = useState<number | null>(() => readNumber(SHIFT_KEY));
  const [booting, setBooting] = useState(true);
  const [methods, setMethods] = useState<PosPaymentMethod[]>([]);
  const [cart, setCart] = useState<PosCart | null>(null);
  const [busy, setBusy] = useState(false);
  const [variantProductId, setVariantProductId] = useState<number | null>(null);
  const [method, setMethod] = useState("cash");
  const [tendered, setTendered] = useState("");
  const [review, setReview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState<{ sale: PosSale; receipt: PosReceipt | null } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [holdOpen, setHoldOpen] = useState(false);
  const [holdLabel, setHoldLabel] = useState("");
  const [heldOpen, setHeldOpen] = useState(false);
  const [held, setHeld] = useState<PosHeldCart[]>([]);
  const [discardHeld, setDiscardHeld] = useState<PosHeldCart | null>(null);
  const [stockRefresh, setStockRefresh] = useState(0);
  const idempotency = useRef<{ cartId: number; key: string } | null>(null);
  const inFlight = useRef(false);
  const browserRef = useRef<ProductBrowserHandle>(null);

  const shift = useMemo(() => shifts.find((s) => s.id === shiftId) ?? null, [shifts, shiftId]);
  const register = useMemo(
    () => registers.find((r) => r.id === shift?.pos_register_id) ?? shift?.register ?? null,
    [registers, shift],
  );

  const loadShifts = useCallback(async () => {
    const [sRes, rRes, mRes] = await Promise.all([listShifts({ status: "open" }), listRegisters(), getPaymentMethods()]);
    const open = unwrapList<PosShift>(sRes.data).filter((s) => s.status === "open");
    setShifts(open);
    setRegisters(unwrapList<PosRegister>(rRes.data));
    setMethods(mRes.data);
    setShiftId((current) => {
      const next = current && open.some((s) => s.id === current) ? current : (open[0]?.id ?? null);
      writeNumber(SHIFT_KEY, next);
      return next;
    });
  }, []);

  useEffect(() => {
    void Promise.resolve()
      .then(() => loadShifts())
      .catch((err) => pushToast({ title: "POS failed to load", description: apiErrorText(err), tone: "error" }))
      .finally(() => setBooting(false));
  }, [loadShifts, pushToast]);

  // Restore the active cart for this shift (persisted server-side; id cached locally).
  useEffect(() => {
    if (!shiftId) return;
    const storedId = readNumber(cartKey(shiftId));
    let active = true;
    void Promise.resolve().then(async () => {
      setCart(null);
      if (!storedId) return;
      try {
        const res = await getCart(storedId);
        if (!active) return;
        if (res.data.status === "open" && res.data.pos_shift_id === shiftId) setCart(res.data);
        else writeNumber(cartKey(shiftId), null);
      } catch {
        writeNumber(cartKey(shiftId), null);
      }
    });
    return () => {
      active = false;
    };
  }, [shiftId]);

  const applyCart = useCallback(
    (next: PosCart | null) => {
      setCart(next);
      if (shiftId) writeNumber(cartKey(shiftId), next && next.status === "open" ? next.id : null);
    },
    [shiftId],
  );

  const ensureCart = useCallback(async (): Promise<number> => {
    if (cart && cart.status === "open") return cart.id;
    if (!shiftId) throw new Error("Open a shift first.");
    const res = await openCart(shiftId);
    applyCart(res.data);
    return res.data.id;
  }, [cart, shiftId, applyCart]);

  const mutate = useCallback(
    async (fn: () => Promise<{ data: PosCart }>, errorTitle: string): Promise<boolean> => {
      setBusy(true);
      try {
        const res = await fn();
        applyCart(res.data);
        return true;
      } catch (err) {
        pushToast({ title: errorTitle, description: apiErrorText(err), tone: "error" });
        return false;
      } finally {
        setBusy(false);
      }
    },
    [applyCart, pushToast],
  );

  const addVariant = useCallback(
    async (variantId: number, qty: number, label: string) => {
      const ok = await mutate(async () => addCartVariant(await ensureCart(), variantId, qty), "Could not add item");
      if (ok) pushToast({ title: `Added ${label}`, tone: "success" });
      browserRef.current?.focusSearch();
      return ok;
    },
    [ensureCart, mutate, pushToast],
  );

  const onScan = useCallback(
    async (code: string): Promise<boolean> => {
      setBusy(true);
      try {
        const res = await addCartLine(await ensureCart(), code, 1);
        applyCart(res.data);
        const line = res.data.lines.find((l) => l.sku === code) ?? res.data.lines[res.data.lines.length - 1];
        pushToast({ title: `Scanned ${line?.product_name ?? code}`, tone: "success" });
        return true;
      } catch (err) {
        if (apiErrorCode(err) !== "sku_not_found") {
          pushToast({ title: "Scan failed", description: apiErrorText(err), tone: "error" });
        }
        return false;
      } finally {
        setBusy(false);
      }
    },
    [ensureCart, applyCart, pushToast],
  );

  const onPick = useCallback(
    (p: PosProductCard) => {
      if (p.has_variants || !p.default_variant_id) {
        setVariantProductId(p.id);
        return;
      }
      void addVariant(p.default_variant_id, 1, p.name);
    },
    [addVariant],
  );

  const total = cart?.total_amount_minor ?? 0;
  const lines = cart?.lines ?? [];
  const methodInfo = methods.find((m) => m.code === method);
  const tenderedMinor = method === "cash" ? (tendered.trim() === "" ? total : parseBdtToMinor(tendered)) : total;
  const changeMinor = tenderedMinor != null ? Math.max(0, tenderedMinor - total) : 0;
  const stockProblem = lines.some((l) => (l.available != null && l.quantity > l.available) || l.sellable === false);
  const canCharge =
    lines.length > 0 &&
    !busy &&
    !submitting &&
    !!methodInfo?.available &&
    tenderedMinor != null &&
    tenderedMinor >= total &&
    !stockProblem;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "F2") {
        e.preventDefault();
        browserRef.current?.focusSearch();
      } else if (e.key === "F9" && canCharge) {
        e.preventDefault();
        setReview(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canCharge]);

  const placeOrder = async () => {
    if (!cart || !canCharge || tenderedMinor == null || inFlight.current) return;
    inFlight.current = true;
    const key =
      idempotency.current?.cartId === cart.id ? idempotency.current.key : newIdempotencyKey(cart.id);
    idempotency.current = { cartId: cart.id, key };
    setSubmitting(true);
    try {
      const res = await checkoutCart(cart.id, {
        payment_method: method,
        amount_tendered_minor: tenderedMinor,
        idempotency_key: key,
        expected_total_amount_minor: cart.total_amount_minor,
      });
      const sale = res.data;
      let receipt: PosReceipt | null = null;
      try {
        receipt = (await getReceipt(sale.id)).data.payload;
      } catch {
        receipt = null;
      }
      setReview(false);
      setCompleted({ sale, receipt });
      applyCart(null);
      idempotency.current = null;
      setTendered("");
      setStockRefresh((n) => n + 1);
    } catch (err) {
      const code = apiErrorCode(err);
      if (code === "pos_total_changed") {
        const fresh = await getCart(cart.id).catch(() => null);
        if (fresh) applyCart(fresh.data);
        pushToast({
          title: "Total changed",
          description: "Prices or promotions changed. Review the updated total, then confirm again.",
          tone: "error",
        });
      } else {
        pushToast({ title: "Sale not completed", description: apiErrorText(err), tone: "error" });
        if (code === "insufficient_stock" || code === "variant_unavailable") {
          const fresh = await getCart(cart.id).catch(() => null);
          if (fresh) applyCart(fresh.data);
          setReview(false);
        }
      }
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  const heldRegisterId = shift?.pos_register_id ?? null;
  const wantsHeldPanel = searchParams.get("panel") === "held";
  useEffect(() => {
    if (!wantsHeldPanel || heldRegisterId == null) return;
    void Promise.resolve().then(async () => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          params.delete("panel");
          return params;
        },
        { replace: true },
      );
      setHeldOpen(true);
      try {
        setHeld((await listHeldCarts(heldRegisterId)).data);
      } catch (err) {
        pushToast({ title: "Held carts failed", description: apiErrorText(err), tone: "error" });
      }
    });
  }, [wantsHeldPanel, heldRegisterId, setSearchParams, pushToast]);

  const openHeld = async () => {
    if (!shift) return;
    setHeldOpen(true);
    try {
      setHeld((await listHeldCarts(shift.pos_register_id)).data);
    } catch (err) {
      pushToast({ title: "Held carts failed", description: apiErrorText(err), tone: "error" });
    }
  };

  if (booting) {
    return (
      <div className="flex justify-center py-20">
        <Spinner label="Loading register…" />
      </div>
    );
  }

  if (!shift) {
    return <StartShiftPanel registers={registers} onOpened={loadShifts} />;
  }

  const hasLines = lines.length > 0;

  return (
    <div className="flex flex-col gap-3">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Point of sale</h1>
          <p className="text-xs text-muted">
            {register ? `${register.name} (${register.code})` : `Register #${shift.pos_register_id}`} · Shift #{shift.id}
            {" · "}F2 search · Enter scan · F9 charge
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {shifts.length > 1 ? (
            <select
              aria-label="Active shift"
              value={shift.id}
              onChange={(e) => {
                const next = Number(e.target.value);
                setShiftId(next);
                writeNumber(SHIFT_KEY, next);
              }}
              className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-2.5 py-1.5 text-xs font-medium"
            >
              {shifts.map((s) => {
                const r = registers.find((x) => x.id === s.pos_register_id);
                return (
                  <option key={s.id} value={s.id}>
                    {r?.name ?? `Register #${s.pos_register_id}`} · shift #{s.id}
                  </option>
                );
              })}
            </select>
          ) : null}
          <Button size="sm" variant="secondary" onClick={() => void openHeld()}>
            Held carts
          </Button>
          <Button size="sm" variant="secondary" disabled={!hasLines || busy} onClick={() => setHoldOpen(true)}>
            Hold cart
          </Button>
        </div>
      </header>

      <div className="grid gap-3 lg:h-[calc(100vh-15rem)] lg:min-h-[560px] lg:grid-cols-[minmax(0,65fr)_minmax(340px,35fr)]">
        <ProductBrowser
          ref={browserRef}
          shiftId={shift.id}
          disabled={submitting}
          onScan={onScan}
          onPick={onPick}
          refreshKey={stockRefresh}
        />

        <aside className="surface-panel flex min-h-0 flex-col overflow-y-auto" aria-label="Current sale">
          <div className="space-y-2 border-b border-[var(--color-border)] p-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">
                Current sale{" "}
                <span className="font-medium text-muted">
                  · {formatCount(cart?.item_count ?? 0)} item{(cart?.item_count ?? 0) === 1 ? "" : "s"}
                </span>
              </h2>
              <Button size="sm" variant="ghost" disabled={!hasLines || busy} onClick={() => setConfirmClear(true)}>
                Clear
              </Button>
            </div>
            <CustomerPicker
              customer={cart?.customer ?? null}
              disabled={busy || submitting}
              onSelect={async (c) => {
                await mutate(async () => setCartCustomer(await ensureCart(), c?.id ?? null), "Customer not attached");
              }}
            />
          </div>

          <div className="min-h-[9.5rem] flex-1 overflow-y-auto px-3">
            {hasLines ? (
              <ul className="divide-y divide-[var(--color-border)]">
                {lines.map((l) => (
                  <CartLineRow
                    key={l.id}
                    line={l}
                    disabled={busy || submitting}
                    onQuantity={async (line: PosCartLine, q: number) => {
                      if (!cart) return;
                      await mutate(() => updateCartLine(cart.id, line.id, q), "Quantity not updated");
                    }}
                    onRemove={async (line: PosCartLine) => {
                      if (!cart) return;
                      await mutate(() => removeCartLine(cart.id, line.id), "Item not removed");
                    }}
                  />
                ))}
              </ul>
            ) : (
              <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                <p className="font-semibold">Cart is empty</p>
                <p className="text-sm text-muted">Tap a product or scan a barcode to start a sale.</p>
              </div>
            )}
            {cart && cart.warnings.length > 0 ? (
              <ul className="my-2 space-y-1 rounded-[var(--radius-md)] bg-[var(--color-warning-soft)] p-2 text-[11px] text-[var(--color-warning)]">
                {cart.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            ) : null}
            {cart && hasLines ? (
              <div className="border-t border-[var(--color-border)] py-3">
                <DiscountPanel
                  cart={cart}
                  disabled={busy || submitting}
                  onApplyCoupon={(code) => mutate(() => applyCartCoupon(cart.id, code), "Coupon rejected")}
                  onRemoveCoupon={async () => {
                    await mutate(() => removeCartCoupon(cart.id), "Coupon not removed");
                  }}
                  onApplyManual={(body) => mutate(() => applyManualDiscount(cart.id, body), "Discount rejected")}
                  onRemoveManual={async () => {
                    await mutate(() => removeManualDiscount(cart.id), "Discount not removed");
                  }}
                />
              </div>
            ) : null}
          </div>

          <div className="space-y-2.5 border-t border-[var(--color-border)] p-3">
            <dl className="space-y-1 text-sm" aria-label="Totals">
              <TotalRow label="Subtotal" value={formatMinor(cart?.subtotal_amount_minor ?? 0)} />
              {cart && cart.campaign_discount_amount_minor > 0 ? (
                <TotalRow label="Promotion" value={`−${formatMinor(cart.campaign_discount_amount_minor)}`} tone="success" />
              ) : null}
              {cart && cart.coupon_discount_amount_minor > 0 ? (
                <TotalRow label={`Coupon ${cart.coupon_code ?? ""}`} value={`−${formatMinor(cart.coupon_discount_amount_minor)}`} tone="success" />
              ) : null}
              {cart && cart.manual_discount_amount_minor > 0 ? (
                <TotalRow label="Store discount" value={`−${formatMinor(cart.manual_discount_amount_minor)}`} tone="success" />
              ) : null}
              <TotalRow
                label={cart && cart.tax_rate_bps > 0 ? `Tax (${cart.tax_rate_bps / 100}%)` : "Tax"}
                value={formatMinor(cart?.tax_amount_minor ?? 0)}
              />
              <TotalRow label="Shipping" value="In-store · ৳0" muted />
              <div className="flex items-baseline justify-between border-t border-dashed border-[var(--color-border)] pt-1.5">
                <dt className="font-bold">Total</dt>
                <dd className="text-xl font-bold tabular-nums text-[var(--color-primary)]" data-testid="pos-total">
                  {formatMinor(total)}
                </dd>
              </div>
            </dl>

            <fieldset className="space-y-1.5">
              <legend className="text-[11px] font-semibold uppercase tracking-wide text-muted">Payment</legend>
              <div className="grid grid-cols-3 gap-1.5">
                {methods.map((m) => (
                  <button
                    key={m.code}
                    type="button"
                    aria-pressed={method === m.code}
                    disabled={!m.available}
                    title={m.reason ?? undefined}
                    onClick={() => setMethod(m.code)}
                    className={`truncate whitespace-nowrap rounded-[var(--radius-md)] border px-1 py-1.5 text-xs font-semibold admin-transition disabled:cursor-not-allowed disabled:opacity-45 ${
                      method === m.code
                        ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                        : "border-[var(--color-border)] bg-white"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              {methods.some((m) => !m.available) ? (
                <p className="text-[11px] text-muted">
                  Card and wallet need a verified in-store integration.
                </p>
              ) : null}
              {method === "cash" ? (
                <div className="space-y-1.5">
                  <label className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium">Cash received (৳)</span>
                    <input
                      inputMode="decimal"
                      value={tendered}
                      placeholder={minorToBdtInput(total)}
                      onChange={(e) => setTendered(e.target.value)}
                      className="w-32 rounded-[var(--radius-md)] border border-[var(--color-border)] px-2.5 py-1.5 text-right text-sm tabular-nums"
                    />
                  </label>
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    {total > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {tenderSuggestions(total).map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setTendered(minorToBdtInput(s))}
                            className="rounded-[var(--radius-pill)] border border-[var(--color-border)] px-2 py-0.5 text-[11px] font-medium hover:border-[var(--color-primary)]/40"
                          >
                            {s === total ? "Exact" : formatMinor(s)}
                          </button>
                        ))}
                      </div>
                    ) : null}
                    {tenderedMinor == null ? (
                      <p className="text-xs text-[var(--color-danger)]">Enter a valid BDT amount.</p>
                    ) : tenderedMinor < total ? (
                      <p className="text-xs text-[var(--color-danger)]">Short by {formatMinor(total - tenderedMinor)}.</p>
                    ) : (
                      <p className="text-xs text-muted">
                        Change: <strong className="text-[var(--color-text-primary)]">{formatMinor(changeMinor)}</strong>
                      </p>
                    )}
                  </div>
                </div>
              ) : null}
            </fieldset>

            <Button className="w-full !py-3 text-base" disabled={!canCharge} onClick={() => setReview(true)}>
              Place order · {formatMinor(total)}
            </Button>
            {stockProblem ? (
              <p className="text-center text-[11px] text-[var(--color-danger)]">Resolve stock issues before charging.</p>
            ) : null}
          </div>
        </aside>
      </div>

      <VariantPickerModal
        shiftId={shift.id}
        productId={variantProductId}
        onClose={() => {
          setVariantProductId(null);
          browserRef.current?.focusSearch();
        }}
        onAdd={async (v, qty) => {
          const ok = await addVariant(v.id, qty, v.label ?? v.sku);
          if (ok) setVariantProductId(null);
        }}
      />

      <Modal
        open={review}
        onClose={() => (submitting ? undefined : setReview(false))}
        title="Review sale"
        footer={
          <>
            <Button variant="secondary" disabled={submitting} onClick={() => setReview(false)}>
              Back
            </Button>
            <Button disabled={!canCharge} onClick={() => void placeOrder()}>
              {submitting ? "Processing…" : `Confirm ${methodInfo?.label ?? method} · ${formatMinor(total)}`}
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm">
          <ul className="max-h-48 divide-y divide-[var(--color-border)] overflow-y-auto">
            {lines.map((l) => (
              <li key={l.id} className="flex justify-between gap-2 py-1.5">
                <span className="min-w-0 truncate">
                  {l.quantity} × {l.product_name ?? l.name_snapshot}
                  {l.variant_label ? <span className="text-muted"> · {l.variant_label}</span> : null}
                </span>
                <span className="tabular-nums">{formatMinor(l.line_total_amount_minor)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-1 border-t border-[var(--color-border)] pt-2">
            <TotalRow label="Customer" value={cart?.customer?.name ?? "Walk-in customer"} />
            <TotalRow label="Discounts" value={`−${formatMinor(cart?.discount_amount_minor ?? 0)}`} />
            <TotalRow label="Tax" value={formatMinor(cart?.tax_amount_minor ?? 0)} />
            <TotalRow label="Total (server-calculated)" value={formatMinor(total)} />
            {method === "cash" && tenderedMinor != null ? (
              <>
                <TotalRow label="Cash received" value={formatMinor(tenderedMinor)} />
                <TotalRow label="Change due" value={formatMinor(changeMinor)} />
              </>
            ) : null}
          </dl>
          <p className="text-xs text-muted">
            Stock, prices and promotions are re-validated on the server. If anything changed you will be asked to review again.
          </p>
        </div>
      </Modal>

      <Modal
        open={completed != null}
        onClose={() => {
          setCompleted(null);
          browserRef.current?.focusSearch();
        }}
        title="Sale completed"
        footer={
          <>
            {completed?.sale.order?.order_number ? (
              <Link
                to={`/commerce/orders/${completed.sale.order.order_number}`}
                className="mr-auto self-center text-sm font-semibold text-[var(--color-primary)]"
              >
                View order
              </Link>
            ) : null}
            <Button
              variant="secondary"
              disabled={!completed?.receipt}
              onClick={() =>
                printReceipt(completed?.receipt?.paper_width_mm === 58 ? 58 : 80)
              }
            >
              Print receipt
            </Button>
            <Button
              onClick={() => {
                setCompleted(null);
                browserRef.current?.focusSearch();
              }}
            >
              New sale
            </Button>
          </>
        }
      >
        {completed ? (
          <div className="space-y-3">
            <p className="text-sm">
              Paid in cash · change due{" "}
              <strong className="text-lg">{formatMinor(completed.sale.change_amount_minor ?? 0)}</strong>
            </p>
            {completed.receipt ? (
              <ReceiptView receipt={completed.receipt} />
            ) : (
              <p className="text-sm text-muted">Receipt could not be loaded. Reprint it from Sales / payments.</p>
            )}
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={confirmClear}
        title="Clear this cart?"
        message="All items, the coupon and any store discount will be removed. This cannot be undone."
        confirmLabel="Clear cart"
        danger
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          setConfirmClear(false);
          if (cart) void mutate(() => clearCart(cart.id), "Cart not cleared");
        }}
      />

      <Modal
        open={holdOpen}
        onClose={() => setHoldOpen(false)}
        title="Hold this cart"
        footer={
          <>
            <Button variant="secondary" onClick={() => setHoldOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={busy}
              onClick={() => {
                if (!cart) return;
                setBusy(true);
                void holdCart(cart.id, holdLabel || undefined)
                  .then(() => {
                    applyCart(null);
                    setHoldOpen(false);
                    setHoldLabel("");
                    pushToast({ title: "Cart held", description: "Resume it from Held carts.", tone: "success" });
                  })
                  .catch((err) => pushToast({ title: "Hold failed", description: apiErrorText(err), tone: "error" }))
                  .finally(() => setBusy(false));
              }}
            >
              Hold cart
            </Button>
          </>
        }
      >
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Label (optional)</span>
          <input
            autoFocus
            value={holdLabel}
            maxLength={80}
            onChange={(e) => setHoldLabel(e.target.value)}
            placeholder="e.g. Customer in fitting room"
            className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2"
          />
        </label>
        <p className="mt-2 text-xs text-muted">
          Held carts do not reserve stock. Prices and availability are re-checked when the cart is resumed.
        </p>
      </Modal>

      <Modal open={heldOpen} onClose={() => setHeldOpen(false)} title="Held carts" size="lg">
        {held.length === 0 ? (
          <p className="text-sm text-muted">No held carts on this register.</p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {held.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <div>
                  <p className="font-semibold">{h.hold_label ?? h.cart_ref}</p>
                  <p className="text-xs text-muted">
                    {formatCount(h.line_count)} line{h.line_count === 1 ? "" : "s"} · {formatMinor(h.total_amount_minor)}
                    {h.customer ? ` · ${h.customer}` : ""}
                    {h.held_at ? ` · ${new Date(h.held_at).toLocaleTimeString()}` : ""}
                    {h.cashier ? ` · by ${h.cashier}` : ""}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="ghost" onClick={() => setDiscardHeld(h)}>
                    Discard
                  </Button>
                  <Button
                    size="sm"
                    disabled={hasLines || busy}
                    title={hasLines ? "Hold or clear the current cart first" : undefined}
                    onClick={() => {
                      setBusy(true);
                      void resumeCart(h.id, shift.id)
                        .then((res) => {
                          applyCart(res.data);
                          setHeldOpen(false);
                          pushToast({
                            title: "Cart resumed",
                            description: res.data.warnings.length ? res.data.warnings.join(" ") : undefined,
                            tone: "success",
                          });
                        })
                        .catch((err) => pushToast({ title: "Resume failed", description: apiErrorText(err), tone: "error" }))
                        .finally(() => setBusy(false));
                    }}
                  >
                    Resume
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {hasLines ? <p className="mt-2 text-xs text-muted">Hold or clear the current cart before resuming another.</p> : null}
      </Modal>

      <ConfirmDialog
        open={discardHeld != null}
        title="Discard held cart?"
        message="The held cart will be voided. No stock or payment is affected."
        confirmLabel="Discard"
        danger
        onCancel={() => setDiscardHeld(null)}
        onConfirm={() => {
          const target = discardHeld;
          setDiscardHeld(null);
          if (!target) return;
          void voidCart(target.id)
            .then(() => {
              setHeld((rows) => rows.filter((r) => r.id !== target.id));
              pushToast({ title: "Held cart discarded", tone: "success" });
            })
            .catch((err) => pushToast({ title: "Discard failed", description: apiErrorText(err), tone: "error" }));
        }}
      />
    </div>
  );
}

function TotalRow({ label, value, tone, muted }: { label: string; value: string; tone?: "success"; muted?: boolean }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className={muted ? "text-muted" : ""}>{label}</dt>
      <dd className={`tabular-nums ${tone === "success" ? "text-[var(--color-success)]" : muted ? "text-muted" : ""}`}>{value}</dd>
    </div>
  );
}

function StartShiftPanel({ registers, onOpened }: { registers: PosRegister[]; onOpened: () => Promise<void> }) {
  const { hasPermission } = useAuth();
  const { pushToast } = useUi();
  const [registerId, setRegisterId] = useState<number | null>(registers[0]?.id ?? null);
  const [float, setFloat] = useState("");
  const [saving, setSaving] = useState(false);
  const floatMinor = float.trim() === "" ? 0 : parseBdtToMinor(float);

  return (
    <div className="mx-auto max-w-lg space-y-4 py-8">
      <div>
        <h1 className="text-xl font-bold">Point of sale</h1>
        <p className="text-sm text-muted">No open shift. Start a shift on a register to begin selling.</p>
      </div>
      {registers.length === 0 ? (
        <div className="surface-panel p-4 text-sm">
          <p className="font-semibold">No registers configured</p>
          <p className="text-muted">
            {hasPermission("pos.manage") ? (
              <>
                Create one on the <Link className="font-semibold text-[var(--color-primary)]" to="/commerce/pos">Registers</Link> page.
              </>
            ) : (
              "Ask a POS manager to create a register."
            )}
          </p>
        </div>
      ) : (
        <form
          className="surface-panel space-y-3 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!registerId || floatMinor == null) return;
            setSaving(true);
            void openShift(registerId, floatMinor)
              .then(async () => {
                pushToast({ title: "Shift opened", tone: "success" });
                await onOpened();
              })
              .catch((err) => pushToast({ title: "Shift not opened", description: apiErrorText(err), tone: "error" }))
              .finally(() => setSaving(false));
          }}
        >
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Register</span>
            <select
              value={registerId ?? ""}
              onChange={(e) => setRegisterId(Number(e.target.value) || null)}
              className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3 py-2"
            >
              {registers.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.code})
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Opening cash float (৳)</span>
            <input
              inputMode="decimal"
              value={float}
              onChange={(e) => setFloat(e.target.value)}
              placeholder="0"
              className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2"
            />
            {floatMinor == null ? <span className="text-xs text-[var(--color-danger)]">Enter a valid BDT amount.</span> : null}
          </label>
          <Button type="submit" disabled={!registerId || floatMinor == null || saving}>
            {saving ? "Opening…" : "Open shift"}
          </Button>
        </form>
      )}
    </div>
  );
}
