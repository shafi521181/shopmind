import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { CouponsPage } from "@/features/growth/CouponsPage";

vi.mock("@/context/UiContext", () => ({
  useUi: () => ({ pushToast: vi.fn() }),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ hasPermission: () => true }),
}));

vi.mock("@/services/marketing", () => ({
  listCoupons: vi.fn(async () => ({
    data: [
      {
        id: 1,
        code: "M6TEST10",
        status: "active",
        discount_type: "percent_off",
        discount_value: 10,
        redemption_count: 2,
      },
    ],
    meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 },
  })),
  listCampaigns: vi.fn(async () => ({ data: { data: [] } })),
  getCoupon: vi.fn(),
  createCoupon: vi.fn(),
  updateCoupon: vi.fn(),
  toggleCoupon: vi.fn(),
  bulkCouponStatus: vi.fn(),
  approveCoupon: vi.fn(),
}));

describe("CouponsPage", () => {
  it("renders coupons table and controls", async () => {
    render(
      <MemoryRouter>
        <CouponsPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("M6TEST10")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /\+ Create coupon/i })).toBeInTheDocument();
  });
});
