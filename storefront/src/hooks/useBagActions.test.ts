import { describe, expect, it, vi, afterEach } from "vitest";

const addItem = vi.fn();
const commerceAdd = vi.fn();
const canAddToCart = vi.fn();

vi.mock("@/lib/integration-mode", () => ({
  checkoutFixturesEnabled: vi.fn(() => false),
}));

vi.mock("@/providers/LiveCartProvider", () => ({
  useLiveCart: () => ({
    addItem,
    pending: false,
  }),
}));

vi.mock("@/providers/CommerceProvider", () => ({
  useCommerce: () => ({
    addToCart: commerceAdd,
    canAddToCart,
  }),
}));

import { renderHook, act } from "@testing-library/react";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";
import { useBagActions } from "./useBagActions";

afterEach(() => {
  vi.clearAllMocks();
  vi.mocked(checkoutFixturesEnabled).mockReturnValue(false);
});

describe("CAT-CLEAN-1 useBagActions", () => {
  it("routes addToBag to live cart when fixtures are off", async () => {
    addItem.mockResolvedValue({});
    const { result } = renderHook(() => useBagActions());
    expect(result.current.live).toBe(true);

    let outcome: Awaited<ReturnType<typeof result.current.addToBag>> | undefined;
    await act(async () => {
      outcome = await result.current.addToBag({
        productId: "12",
        variantId: "99",
        quantity: 2,
      });
    });

    expect(addItem).toHaveBeenCalledWith(99, 2);
    expect(commerceAdd).not.toHaveBeenCalled();
    expect(outcome).toEqual({ ok: true });
  });

  it("refuses non-numeric live variants", async () => {
    const { result } = renderHook(() => useBagActions());
    const outcome = await result.current.addToBag({
      productId: "fx-1",
      variantId: "fx-1-v1",
    });
    expect(outcome.ok).toBe(false);
    expect(addItem).not.toHaveBeenCalled();
  });

  it("canQuickAdd requires a positive numeric variant in live mode", () => {
    const { result } = renderHook(() => useBagActions());
    expect(result.current.canQuickAdd("1", "42", "in_stock")).toBe(true);
    expect(result.current.canQuickAdd("1", "fx-v1", "in_stock")).toBe(false);
    expect(result.current.canQuickAdd("1", "42", "out_of_stock")).toBe(false);
  });
});
