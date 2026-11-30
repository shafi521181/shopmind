import { describe, expect, it, vi, afterEach } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ShippingSettingsPage } from "@/features/admin/ShippingSettingsPage";

vi.mock("@/context/UiContext", () => ({
  useUi: () => ({ pushToast: vi.fn() }),
}));

vi.mock("@/services/shipping-settings", () => ({
  fetchShippingSettings: vi.fn(async () => ({
    data: {
      methods: [
        { code: "standard", label: "Standard Delivery", enabled: true, sort_order: 0, source: "config" },
        { code: "express", label: "Express Delivery", enabled: true, sort_order: 1, source: "config" },
      ],
      zones: [],
      config_fallback_active: true,
      config_methods: {},
      courier_readiness: {
        default_provider: "sandbox",
        live_verified_claim: false,
        global_live_calls_authorized: false,
        providers: [
          {
            code: "sandbox",
            label: "ShopMind Sandbox Courier",
            readiness: "MOCKED",
            credentials_ready: true,
            enabled: true,
            sandbox_mode: true,
            authorized_for_live_calls: false,
            live_verified: false,
            blockers: [],
          },
          {
            code: "pathao",
            label: "Pathao Courier",
            readiness: "CONFIGURED",
            credentials_ready: true,
            enabled: true,
            sandbox_mode: true,
            authorized_for_live_calls: false,
            live_verified: false,
            webhook_configured: false,
            blockers: ["PATHAO_LIVE_CALLS_AUTHORIZED false"],
          },
        ],
      },
    },
  })),
  fetchShippingReadiness: vi.fn(),
  upsertShippingMethod: vi.fn(),
  createShippingZone: vi.fn(),
  updateShippingZone: vi.fn(),
  deleteShippingZone: vi.fn(),
  syncShippingZoneRates: vi.fn(),
  previewShippingQuote: vi.fn(),
}));

afterEach(() => {
  cleanup();
});

describe("ShippingSettingsPage", () => {
  it("renders methods and config fallback badge", async () => {
    const { unmount } = render(
      <MemoryRouter>
        <ShippingSettingsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Shipping Settings")).toBeInTheDocument();
    expect(screen.getByText("Config fee fallback active")).toBeInTheDocument();
    expect(screen.getByText("Standard Delivery")).toBeInTheDocument();
    expect(screen.getByText("Express Delivery")).toBeInTheDocument();
    expect(screen.getByText("Courier readiness")).toBeInTheDocument();
    expect(screen.getByText("MOCKED")).toBeInTheDocument();
    expect(screen.getByText("CONFIGURED")).toBeInTheDocument();
    unmount();
  });
});
