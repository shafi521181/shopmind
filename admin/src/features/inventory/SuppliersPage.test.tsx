import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { SuppliersPage } from "@/features/inventory/SuppliersPage";

vi.mock("@/context/UiContext", () => ({
  useUi: () => ({ pushToast: vi.fn() }),
}));

vi.mock("@/services/inventory", () => ({
  listSuppliers: vi.fn(async () => ({
    data: {
      data: [
        {
          id: 1,
          code: "ACME_BD",
          name: "Acme Supply BD",
          contact_name: "Tariq",
          status: "active",
          email: "supply@acme.test",
        },
      ],
      current_page: 1,
      last_page: 1,
      per_page: 25,
      total: 1,
    },
  })),
  lookupVariants: vi.fn(async () => ({ data: [] })),
  getSupplier: vi.fn(),
  createSupplier: vi.fn(),
  updateSupplier: vi.fn(),
  syncSupplierVariants: vi.fn(),
}));

describe("SuppliersPage", () => {
  it("renders supplier directory rows", async () => {
    render(
      <MemoryRouter>
        <SuppliersPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Acme Supply BD")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Supplier management" })).toBeInTheDocument();
  });
});
