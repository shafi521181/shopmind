import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { CustomerDirectoryPage } from "@/features/crm/CustomerDirectoryPage";

vi.mock("@/context/UiContext", () => ({
  useUi: () => ({ pushToast: vi.fn() }),
}));

vi.mock("@/services/crm", () => ({
  listCustomers: vi.fn(async () => ({
    data: [
      {
        id: 9,
        name: "Nadia Rahman",
        email: "nadia@example.com",
        profile: { display_name: "Nadia", lifecycle_stage: "active", tags: ["vip"] },
      },
    ],
    meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 },
  })),
  customersSummary: vi.fn(async () => ({
    data: { total: 1, active: 1, vip: 0, lead: 0 },
  })),
  exportCustomers: vi.fn(async () => ({ data: [] })),
}));

describe("CustomerDirectoryPage", () => {
  it("renders CRM directory rows", async () => {
    render(
      <MemoryRouter>
        <CustomerDirectoryPage />
      </MemoryRouter>,
    );
    expect(await screen.findAllByText("Nadia")).not.toHaveLength(0);
    expect(screen.getByRole("heading", { name: "Customers" })).toBeInTheDocument();
  });
});
