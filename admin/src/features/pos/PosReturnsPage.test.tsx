import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

const ui = { pushToast: vi.fn() };
vi.mock("@/context/UiContext", () => ({ useUi: () => ui }));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ hasPermission: () => true, hasAnyPermission: () => true }),
}));
vi.mock("@/services/inventory", () => ({ listWarehouses: vi.fn(async () => ({ data: [] })) }));
vi.mock("@/services/finance", () => ({ reconcilePosShift: vi.fn() }));

const api = vi.hoisted(() => ({
  listShifts: vi.fn(async () => ({ data: [{ id: 5, status: "open", pos_register_id: 3 }] })),
  listSales: vi.fn(async () => ({
    data: { data: [{ id: 40, receipt_number: "RCPT-40", total_amount_minor: 135000, status: "partially_returned", order: { id: 1, order_number: "ORD-POS-40" } }], current_page: 1, last_page: 1, per_page: 25, total: 1 },
  })),
  getReturnEligibility: vi.fn(async () => ({
    data: {
      sale_id: 40,
      total_amount_minor: 135000,
      refunded_amount_minor: 90000,
      refundable_remaining_minor: 45000,
      refund_method: "cash",
      lines: [
        { order_item_id: 1, product_variant_id: 100, sku: "MUG-1", name: "Clay Mug", sold_quantity: 3, returned_quantity: 2, returnable_quantity: 1, unit_price_amount_minor: 50000, unit_refund_amount_minor: 45000 },
      ],
    },
  })),
  processReturn: vi.fn(async () => ({ data: { id: 9, return_ref: "PR-1", refund_amount_minor: 45000 } })),
  closeShift: vi.fn(),
  createRegister: vi.fn(),
  getReceipt: vi.fn(),
  listRegisters: vi.fn(),
  openShift: vi.fn(),
}));
vi.mock("@/services/pos", () => api);
vi.mock("./terminal/PosTerminalPage", () => ({ PosTerminalPage: () => null }));

import { PosReturnsPage } from "./PosPages";

afterEach(() => cleanup());

describe("PosReturnsPage", () => {
  it("defaults return qty to zero, caps at the returnable amount and requires confirmation", async () => {
    render(
      <MemoryRouter>
        <PosReturnsPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/Receipt or order number/), { target: { value: "RCPT-40" } });
    fireEvent.click(screen.getByRole("button", { name: "Find sale" }));

    const qty = await screen.findByLabelText("Return quantity for MUG-1");
    expect(qty).toHaveValue(0);
    const process = screen.getByRole("button", { name: "Process return" });
    expect(process).toBeDisabled();

    fireEvent.change(qty, { target: { value: "5" } });
    expect(qty).toHaveValue(1);
    expect(screen.getByText(/Estimated cash refund/).textContent).toMatch(/450/);

    fireEvent.click(process);
    expect(api.processReturn).not.toHaveBeenCalled();
    const dialogConfirm = (await screen.findAllByRole("button", { name: "Process return" })).at(-1);
    fireEvent.click(dialogConfirm!);
    await waitFor(() =>
      expect(api.processReturn).toHaveBeenCalledWith(40, {
        pos_shift_id: 5,
        type: "return",
        reason: "Defective / damaged",
        lines: [{ product_variant_id: 100, quantity: 1 }],
      }),
    );
  }, 30000);
});
