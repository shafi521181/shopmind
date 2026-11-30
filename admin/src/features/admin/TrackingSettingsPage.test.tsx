import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const ui = { pushToast: vi.fn() };
vi.mock("@/context/UiContext", () => ({ useUi: () => ui }));

const api = vi.hoisted(() => ({
  fetchTrackingSettings: vi.fn(),
  updateTrackingSettings: vi.fn(),
}));
vi.mock("@/services/tracking-settings", () => api);

import { TrackingSettingsPage } from "./TrackingSettingsPage";

describe("TrackingSettingsPage", () => {
  beforeEach(() => {
    api.fetchTrackingSettings.mockReset();
    api.updateTrackingSettings.mockReset();
    ui.pushToast.mockReset();
  });

  it("shows readiness without secret values", async () => {
    api.fetchTrackingSettings.mockResolvedValue({
      data: {
        transport: "mock",
        transport_is_mock: true,
        effective_transport: "mock",
        live_calls_authorized: false,
        live_verified: false,
        live_verified_claim: false,
        accuracy_status: "UNVERIFIED",
        readiness_state: "MOCKED",
        secrets_note: "Secrets stay in env.",
        credential_env_names: ["GA4_API_SECRET", "META_CAPI_ACCESS_TOKEN", "TRACKING_LIVE_CALLS_AUTHORIZED"],
        live_verification_steps: ["Keep mock until ready"],
        purchase_rules: { cod: "order_confirmed", online: "payment_captured" },
        blockers: ["TRACKING_LIVE_CALLS_AUTHORIZED is false."],
        channels: [
          {
            code: "ga4",
            label: "Google Analytics 4",
            enabled: true,
            credentials_ready: false,
            readiness: "MOCKED",
            state: "MOCKED",
          },
          {
            code: "meta",
            label: "Meta Pixel / CAPI",
            enabled: true,
            credentials_ready: false,
            readiness: "MOCKED",
            state: "MOCKED",
          },
        ],
      },
    });

    render(
      <MemoryRouter>
        <TrackingSettingsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText("GA4 & Meta tracking")).toBeInTheDocument();
    expect(screen.getByText("Secrets stay in env.")).toBeInTheDocument();
    expect(screen.getByText("GA4_API_SECRET")).toBeInTheDocument();
    expect(screen.getAllByText("MOCKED").length).toBeGreaterThan(0);
    await waitFor(() => expect(api.fetchTrackingSettings).toHaveBeenCalled());
  });
});
