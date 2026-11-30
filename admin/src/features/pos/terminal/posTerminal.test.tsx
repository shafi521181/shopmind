import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PosCart, PosProductDetail } from "@/services/pos";
import { parseBdtToMinor, tenderSuggestions } from "./posUtils";

const ui = { pushToast: vi.fn() };
vi.mock("@/context/UiContext", () => ({ useUi: () => ui }));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ hasPermission: (p: string) => p === "pos.operate" || p === "pos.manage", hasAnyPermission: () => true }),
}));

const api = vi.hoisted(() => ({
  listShifts: vi.fn(),
  listRegisters: vi.fn(),
  getPaymentMethods: vi.fn(),
  getCatalogFilters: vi.fn(),
  searchPosProducts: vi.fn(),
  getPosProduct: vi.fn(),
  openCart: vi.fn(),
  getCart: vi.fn(),
  addCartVariant: vi.fn(),
  addCartLine: vi.fn(),
  updateCartLine: vi.fn(),
  removeCartLine: vi.fn(),
  clearCart: vi.fn(),
  setCartCustomer: vi.fn(),
  applyCartCoupon: vi.fn(),
  removeCartCoupon: vi.fn(),
  applyManualDiscount: vi.fn(),
  removeManualDiscount: vi.fn(),
  checkoutCart: vi.fn(),
  getReceipt: vi.fn(),
  holdCart: vi.fn(),
  listHeldCarts: vi.fn(),
  resumeCart: vi.fn(),
  voidCart: vi.fn(),
  openShift: vi.fn(),
  searchPosCustomers: vi.fn(),
}));
vi.mock("@/services/pos", () => api);

import { PosTerminalPage } from "./PosTerminalPage";
import { VariantPickerModal } from "./VariantPickerModal";

function cart(partial: Partial<PosCart> = {}): PosCart {
  return {
    id: 11,
    status: "open",
    pos_shift_id: 5,
    customer: null,
    coupon_code: null,
    manual_discount: null,
    subtotal_amount_minor: 0,
    campaign_discount_amount_minor: 0,
    coupon_discount_amount_minor: 0,
    manual_discount_amount_minor: 0,
    discount_amount_minor: 0,
    tax_amount_minor: 0,
    tax_rate_bps: 0,
    shipping_amount_minor: 0,
    total_amount_minor: 0,
    item_count: 0,
    lines: [],
    warnings: [],
    permissions: { manual_discount: true, max_manual_discount_bps: 2000 },
    ...partial,
  };
}

const mugLine = {
  id: 1,
  product_variant_id: 100,
  sku: "MUG-1",
  name_snapshot: "Clay Mug",
  product_name: "Clay Mug",
  variant_label: null,
  quantity: 2,
  unit_price_amount_minor: 50000,
  line_total_amount_minor: 100000,
  available: 10,
  sellable: true,
};

const panjabi: PosProductDetail = {
  id: 2,
  name: "Cotton Panjabi",
  brand: null,
  category: null,
  image_url: null,
  axes: [
    { attribute_id: 1, code: "color", name: "Color", options: [{ value_key: "o1", label: "Black" }, { value_key: "o2", label: "White" }] },
    { attribute_id: 2, code: "size", name: "Size", options: [{ value_key: "o3", label: "M" }, { value_key: "o4", label: "L" }] },
  ],
  variants: [
    {
      id: 201, sku: "PJ-BLK-M", barcode: null, name: null, label: "Color: Black · Size: M", price_amount_minor: 200000,
      compare_at_amount_minor: null, available: 5, image_url: null,
      attributes: [{ attribute_id: 1, name: "Color", value_key: "o1", label: "Black" }, { attribute_id: 2, name: "Size", value_key: "o3", label: "M" }],
    },
    {
      id: 202, sku: "PJ-BLK-L", barcode: null, name: null, label: "Color: Black · Size: L", price_amount_minor: 200000,
      compare_at_amount_minor: null, available: 0, image_url: null,
      attributes: [{ attribute_id: 1, name: "Color", value_key: "o1", label: "Black" }, { attribute_id: 2, name: "Size", value_key: "o4", label: "L" }],
    },
    {
      id: 203, sku: "PJ-WHT-M", barcode: null, name: null, label: "Color: White · Size: M", price_amount_minor: 220000,
      compare_at_amount_minor: null, available: 3, image_url: null,
      attributes: [{ attribute_id: 1, name: "Color", value_key: "o2", label: "White" }, { attribute_id: 2, name: "Size", value_key: "o3", label: "M" }],
    },
  ],
};

beforeEach(() => {
  window.localStorage.clear();
  Object.values(api).forEach((fn) => fn.mockReset());
  ui.pushToast.mockReset();
  api.listShifts.mockResolvedValue({ data: [{ id: 5, status: "open", pos_register_id: 3 }] });
  api.listRegisters.mockResolvedValue({ data: [{ id: 3, code: "REG-1", name: "Front counter" }] });
  api.getPaymentMethods.mockResolvedValue({
    data: [
      { code: "cash", label: "Cash", available: true, reason: null },
      { code: "card", label: "Card", available: false, reason: "No verified card terminal integration is configured." },
      { code: "mobile_wallet", label: "bKash / Nagad", available: false, reason: "No wallet flow." },
    ],
  });
  api.getCatalogFilters.mockResolvedValue({ data: { categories: [{ id: 9, name: "Apparel", parent_id: null }], brands: [] } });
  api.searchPosProducts.mockResolvedValue({
    data: {
      current_page: 1, last_page: 1, per_page: 24, total: 2,
      data: [
        { id: 1, name: "Clay Mug", brand: null, category: null, image_url: null, variant_count: 1, has_variants: false, default_variant_id: 100, sku: "MUG-1", price_min_amount_minor: 50000, price_max_amount_minor: 50000, compare_at_amount_minor: null, available: 10, in_stock: true },
        { id: 2, name: "Cotton Panjabi", brand: null, category: null, image_url: null, variant_count: 3, has_variants: true, default_variant_id: null, sku: null, price_min_amount_minor: 200000, price_max_amount_minor: 220000, compare_at_amount_minor: null, available: 8, in_stock: true },
      ],
    },
  });
  api.getPosProduct.mockResolvedValue({ data: panjabi });
});

afterEach(() => cleanup());

describe("posUtils", () => {
  it("parses BDT input into minor units and rejects garbage", () => {
    expect(parseBdtToMinor("1,250.5")).toBe(125050);
    expect(parseBdtToMinor("৳ 300")).toBe(30000);
    expect(parseBdtToMinor("12.345")).toBeNull();
    expect(parseBdtToMinor("abc")).toBeNull();
    expect(parseBdtToMinor("")).toBeNull();
  });

  it("suggests exact and rounded tender amounts", () => {
    expect(tenderSuggestions(123400)).toEqual([123400, 130000, 150000, 200000]);
    expect(tenderSuggestions(0)).toEqual([]);
  });
});

describe("VariantPickerModal", () => {
  it("never auto-selects, blocks out-of-stock combos and adds the chosen variant", async () => {
    const onAdd = vi.fn(async () => undefined);
    render(<VariantPickerModal shiftId={5} productId={2} onClose={() => undefined} onAdd={onAdd} />);

    const add = await screen.findByRole("button", { name: "Add to cart" });
    expect(add).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Black" }));
    expect(screen.getByRole("button", { name: "L" })).toHaveAttribute("title", "Out of stock");
    expect(add).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "M" }));
    expect(add).toBeEnabled();
    fireEvent.click(add);
    await waitFor(() => expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ id: 201 }), 1));
  });
});

describe("PosTerminalPage", () => {
  it("adds a simple product, shows server totals, disables unverified payments and charges once with a stable key", async () => {
    api.openCart.mockResolvedValue({ data: cart() });
    const filled = cart({ lines: [mugLine], item_count: 2, subtotal_amount_minor: 100000, total_amount_minor: 100000 });
    api.addCartVariant.mockResolvedValue({ data: filled });
    api.checkoutCart
      .mockRejectedValueOnce(new (await import("@/services/api-client")).ApiError("Network", 500, {}))
      .mockResolvedValueOnce({ data: { id: 77, change_amount_minor: 0, order: { id: 1, order_number: "ORD-POS-1" } } });
    api.getReceipt.mockResolvedValue({
      data: {
        receipt_number: "RCPT-1",
        payload: {
          receipt_number: "RCPT-1", order_number: "ORD-POS-1", sold_at: "2026-11-19T10:00:00Z",
          store: { name: "ShopMind AI", address: null, phone: null }, customer_label: "Walk-in customer",
          lines: [{ sku: "MUG-1", name: "Clay Mug", qty: 2, unit_price_amount_minor: 50000, line_total_amount_minor: 100000 }],
          total_amount_minor: 100000, payment_method: "cash", payment_status: "paid",
        },
      },
    });

    render(
      <MemoryRouter>
        <PosTerminalPage />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Clay Mug, add to cart" }));
    await waitFor(() => expect(api.addCartVariant).toHaveBeenCalledWith(11, 100, 1));
    expect(api.openCart).toHaveBeenCalledWith(5);
    expect(await screen.findByTestId("cart-line-MUG-1")).toBeInTheDocument();
    expect(screen.getByTestId("pos-total").textContent).toMatch(/1,000/);

    expect(screen.getByRole("button", { name: "Card" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "bKash / Nagad" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /Place order/ }));
    const confirm = await screen.findByRole("button", { name: /Confirm Cash/ });
    act(() => {
      confirm.click();
      confirm.click();
    });
    await waitFor(() => expect(api.checkoutCart).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(ui.pushToast).toHaveBeenCalledWith(expect.objectContaining({ title: "Sale not completed" })),
    );
    expect(api.checkoutCart).toHaveBeenCalledTimes(1);
    fireEvent.click(await screen.findByRole("button", { name: /Confirm Cash/ }));
    await waitFor(() => expect(api.checkoutCart).toHaveBeenCalledTimes(2));

    const [firstCall, secondCall] = api.checkoutCart.mock.calls;
    expect(firstCall?.[1].idempotency_key).toBeTruthy();
    expect(secondCall?.[1].idempotency_key).toBe(firstCall?.[1].idempotency_key);
    expect(secondCall?.[1]).toMatchObject({ payment_method: "cash", expected_total_amount_minor: 100000, amount_tendered_minor: 100000 });

    const receipt = await screen.findByTestId("pos-receipt");
    expect(within(receipt).getByText("RCPT-1")).toBeInTheDocument();
    expect(within(receipt).getByText("PAID")).toBeInTheDocument();
  }, 30000);

  it("opens the variant selector for variant products and scans exact codes on Enter", async () => {
    api.openCart.mockResolvedValue({ data: cart() });
    api.addCartLine.mockResolvedValue({ data: cart({ lines: [mugLine], total_amount_minor: 100000 }) });

    render(
      <MemoryRouter>
        <PosTerminalPage />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Cotton Panjabi, choose variant" }));
    expect(await screen.findByText("Available combinations")).toBeInTheDocument();
    expect(api.addCartVariant).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "Escape" });

    const search = screen.getByLabelText("Search products or scan barcode");
    fireEvent.change(search, { target: { value: "8900000013001" } });
    fireEvent.keyDown(search, { key: "Enter" });
    await waitFor(() => expect(api.addCartLine).toHaveBeenCalledWith(11, "8900000013001", 1));
  }, 30000);

  it("asks for confirmation before clearing and shows the start-shift panel when no shift is open", async () => {
    window.localStorage.setItem("shopmind.pos.cart.5", "11");
    api.getCart.mockResolvedValue({ data: cart({ lines: [mugLine], total_amount_minor: 100000 }) });
    api.clearCart.mockResolvedValue({ data: cart() });

    render(
      <MemoryRouter>
        <PosTerminalPage />
      </MemoryRouter>,
    );

    expect(await screen.findByTestId("cart-line-MUG-1")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(api.clearCart).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole("button", { name: "Clear cart" }));
    await waitFor(() => expect(api.clearCart).toHaveBeenCalledWith(11));

    cleanup();
    api.listShifts.mockResolvedValue({ data: [] });
    render(
      <MemoryRouter>
        <PosTerminalPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText(/No open shift/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open shift" })).toBeInTheDocument();
  }, 30000);

  it("opens the existing held-carts dialog from the sidebar deep link (?panel=held)", async () => {
    api.openCart.mockResolvedValue({ data: cart() });
    api.listHeldCarts.mockResolvedValue({ data: [] });

    render(
      <MemoryRouter initialEntries={["/commerce/pos/checkout?panel=held"]}>
        <PosTerminalPage />
      </MemoryRouter>,
    );

    await waitFor(() => expect(api.listHeldCarts).toHaveBeenCalledWith(3));
    expect(await screen.findByText("No held carts on this register.")).toBeInTheDocument();
    expect(api.listHeldCarts).toHaveBeenCalledTimes(1);
  }, 30000);
});
