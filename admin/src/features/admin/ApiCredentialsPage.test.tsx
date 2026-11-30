import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiCredentialsPage } from "@/features/admin/SecuritySettingsPages";

vi.mock("@/context/UiContext", () => ({
  useUi: () => ({ pushToast: vi.fn() }),
}));

vi.mock("@/services/governance", () => ({
  listApiCredentials: vi.fn(async () => ({
    data: [{ id: 1, name: "ERP bridge", key_prefix: "sm_abc12345", secret: null }],
  })),
  createApiCredential: vi.fn(),
  rotateApiCredential: vi.fn(),
  revokeApiCredential: vi.fn(),
}));

afterEach(() => {
  cleanup();
});

describe("ApiCredentialsPage", () => {
  it("lists credentials without exposing secrets", async () => {
    render(
      <MemoryRouter>
        <ApiCredentialsPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("API credential management")).toBeInTheDocument();
    expect(await screen.findByText("ERP bridge")).toBeInTheDocument();
    expect(screen.queryByText(/sm_[A-Za-z0-9]{20,}/)).not.toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 0));
  });
});
