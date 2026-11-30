import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PaymentSettingsPage } from "@/features/admin/PaymentSettingsPage";

vi.mock("@/context/UiContext", () => ({
  useUi: () => ({ pushToast: vi.fn() }),
}));

vi.mock("@/services/payment-settings", () => ({
  fetchPaymentSettings: vi.fn(async () => ({
    data: {
      default_provider: "sandbox",
      sandbox_default: true,
      sandbox_mode_label: "SANDBOX — not a real payment",
      secrets_note: "Gateway credentials stay in server environment configuration only.",
      methods: [
        {
          code: "cod",
          label: "Cash on Delivery",
          type: "offline",
          enabled: true,
          credentials_ready: true,
          can_enable: true,
          sandbox_mode: false,
          test_mode_label: null,
          blockers: [],
        },
        {
          code: "sslcommerz",
          label: "Card / SSLCommerz",
          type: "online",
          enabled: false,
          credentials_ready: false,
          can_enable: false,
          sandbox_mode: true,
          test_mode_label: "SANDBOX",
          blockers: ["credentials_missing"],
        },
      ],
    },
  })),
  updatePaymentSettings: vi.fn(),
}));

afterEach(() => {
  cleanup();
});

describe("PaymentSettingsPage", () => {
  it("renders readiness without credential fields", async () => {
    const { unmount } = render(
      <MemoryRouter>
        <PaymentSettingsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Payment Settings")).toBeInTheDocument();
    expect(screen.getByText("Cash on Delivery")).toBeInTheDocument();
    expect(screen.getAllByText(/Credentials stay in server env/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/store_password/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Credentials: missing/i)).toBeInTheDocument();
    unmount();
  });
});
