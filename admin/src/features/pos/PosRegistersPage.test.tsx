import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PosRegistersPage } from "@/features/pos/PosPages";

vi.mock("@/context/UiContext", () => ({
  useUi: () => ({ pushToast: vi.fn() }),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    hasPermission: (p: string) => p === "pos.operate",
    hasAnyPermission: () => true,
  }),
}));

vi.mock("@/services/inventory", () => ({
  listWarehouses: vi.fn(async () => ({ data: [{ id: 1, code: "DHK", name: "Dhaka Hub" }] })),
}));

vi.mock("@/services/pos", () => ({
  listRegisters: vi.fn(async () => ({
    data: [{ id: 1, code: "REG-1", name: "Front counter", status: "active" }],
  })),
  openShift: vi.fn(),
  createRegister: vi.fn(),
}));

afterEach(() => {
  cleanup();
});

describe("PosRegistersPage", () => {
  it("renders register dashboard rows", async () => {
    render(
      <MemoryRouter>
        <PosRegistersPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Register dashboard")).toBeInTheDocument();
    expect(await screen.findByText("Front counter")).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 0));
  });
});
