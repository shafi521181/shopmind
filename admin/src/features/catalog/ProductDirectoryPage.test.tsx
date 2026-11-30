import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProductDirectoryPage } from "@/features/catalog/ProductDirectoryPage";

vi.mock("@/context/UiContext", () => ({
  useUi: () => ({ pushToast: vi.fn() }),
}));

vi.mock("@/services/catalog", () => ({
  listProducts: vi.fn(async () => ({
    data: [
      {
        id: 1,
        name: "Demo Phone",
        slug: "demo-phone",
        status: "draft",
        sku: "SKU-1",
        brand: { id: 1, name: "Acme" },
        category: { id: 2, name: "Mobiles" },
        default_price_amount_minor: 150000,
        currency_code: "BDT",
        stock_available: 4,
      },
    ],
    meta: {
      current_page: 1,
      last_page: 1,
      per_page: 25,
      total: 1,
    },
  })),
  productsSummary: vi.fn(async () => ({
    data: { total: 1, published: 0, draft: 1, archived: 0 },
  })),
  listCategories: vi.fn(async () => ({ data: [] })),
  listBrands: vi.fn(async () => ({ data: [] })),
  deleteProduct: vi.fn(),
  transitionProduct: vi.fn(),
  bulkUpdateProducts: vi.fn(),
}));

describe("ProductDirectoryPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders product directory rows from API", async () => {
    render(
      <MemoryRouter>
        <ProductDirectoryPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Demo Phone")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Products" })).toBeInTheDocument();
  });
});
