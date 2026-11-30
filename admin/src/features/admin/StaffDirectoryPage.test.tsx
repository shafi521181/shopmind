import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StaffDirectoryPage } from "@/features/admin/StaffPages";

vi.mock("@/context/UiContext", () => ({
  useUi: () => ({ pushToast: vi.fn() }),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    hasPermission: (p: string) => p === "users.view",
    hasAnyPermission: () => true,
  }),
}));

vi.mock("@/services/governance", () => ({
  listStaff: vi.fn(async () => ({
    data: {
      data: [
        {
          id: 2,
          name: "Ayesha Khan",
          email: "ay******@example.com",
          staff_role: "manager",
          status: "active",
          teams: [{ id: 1, name: "Ops" }],
        },
      ],
    },
  })),
  suspendStaff: vi.fn(),
  activateStaff: vi.fn(),
}));

afterEach(() => {
  cleanup();
});

describe("StaffDirectoryPage", () => {
  it("renders staff directory with masked email", async () => {
    render(
      <MemoryRouter>
        <StaffDirectoryPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Staff directory")).toBeInTheDocument();
    expect(await screen.findByText("Ayesha Khan")).toBeInTheDocument();
    expect(screen.getByText("ay******@example.com")).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 0));
  });
});
