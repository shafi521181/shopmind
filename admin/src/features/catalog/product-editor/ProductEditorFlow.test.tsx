import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ProductEditorPage } from "@/features/catalog/ProductEditorPage";

type VariantInput = { sku: string };

const m = vi.hoisted(() => ({
  createProduct: vi.fn(async (body: { variants: VariantInput[] }) => ({
    data: {
      id: 99,
      slug: "f11-tee",
      status: "draft",
      variants: body.variants.map((v, i) => ({ id: 500 + i, sku: v.sku })),
    },
  })),
  uploadMedia: vi.fn(async () => ({ data: { id: 900 } })),
  reorderMedia: vi.fn(async () => ({})),
  createAdjustment: vi.fn(async () => ({ data: { status: "posted" } })),
  transitionProduct: vi.fn(async () => ({ data: { id: 99, status: "published" } })),
  getProduct: vi.fn(async () => ({
    data: {
      id: 42,
      name: "Edit Tee",
      slug: "edit-tee",
      status: "draft",
      product_type: "variable",
      visibility: "catalog",
      description: "",
      category_id: 3,
      additional_category_ids: [],
      variants: [
        { id: 7, sku: "ET-BLACK-S", name: "Black / S", status: "active", is_default: true, price_amount_minor: 90000, compare_at_amount_minor: null },
        { id: 8, sku: "ET-WHITE-S", name: "White / S", status: "active", is_default: false, price_amount_minor: 90000, compare_at_amount_minor: null },
      ],
      attribute_values: [
        { attribute_id: 1, attribute_option_id: 11, value_text: null, product_variant_id: 7 },
        { attribute_id: 2, attribute_option_id: 21, value_text: null, product_variant_id: 7 },
        { attribute_id: 1, attribute_option_id: 12, value_text: null, product_variant_id: 8 },
        { attribute_id: 2, attribute_option_id: 21, value_text: null, product_variant_id: 8 },
      ],
      media: [],
      specifications: [],
      relations: [],
      inventory_balances: [],
    },
  })),
  updateProduct: vi.fn(async () => ({ data: { id: 42, slug: "edit-tee", status: "draft" } })),
  updateVariant: vi.fn(async () => ({ data: {} })),
}));

vi.mock("@/context/UiContext", () => {
  const ui = { pushToast: vi.fn() };
  return { useUi: () => ui };
});
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ hasPermission: () => true, hasAnyPermission: () => true }),
}));

vi.mock("@/services/catalog", () => ({
  listBrands: vi.fn(async () => ({ data: [{ id: 1, name: "Acme", slug: "acme" }] })),
  listCategories: vi.fn(async () => ({
    data: [
      { id: 2, name: "Apparel", slug: "apparel", parent_id: null },
      { id: 3, name: "T-Shirts", slug: "t-shirts", parent_id: 2 },
    ],
  })),
  listAttributes: vi.fn(async () => ({
    data: [
      {
        id: 1,
        name: "Color",
        code: "color",
        is_active: true,
        is_variant_axis: true,
        options: [
          { id: 11, value: "black", label: "Black" },
          { id: 12, value: "white", label: "White" },
          { id: 13, value: "navy", label: "Navy", is_active: false },
        ],
      },
      {
        id: 2,
        name: "Size",
        code: "size",
        is_active: true,
        is_variant_axis: true,
        options: [
          { id: 21, value: "s", label: "S" },
          { id: 22, value: "m", label: "M" },
        ],
      },
    ],
  })),
  listProducts: vi.fn(async () => ({ data: [] })),
  createProduct: m.createProduct,
  uploadMedia: m.uploadMedia,
  attachLibraryMedia: vi.fn(),
  updateCatalogMedia: vi.fn(),
  listCatalogMedia: vi.fn(async () => ({ data: [] })),
  reorderMedia: m.reorderMedia,
  deleteMedia: vi.fn(),
  transitionProduct: m.transitionProduct,
  getProduct: m.getProduct,
  updateProduct: m.updateProduct,
  createVariant: vi.fn(),
  updateVariant: m.updateVariant,
  deleteVariant: vi.fn(),
  duplicateProduct: vi.fn(),
  aiSuggestProduct: vi.fn(),
  variantPriceMinor: () => 0,
}));

vi.mock("@/services/inventory", () => ({
  listWarehouses: vi.fn(async () => ({ data: [{ id: 4, code: "DHK", name: "Dhaka Hub", status: "active", is_default: true }] })),
  createAdjustment: m.createAdjustment,
}));

vi.mock("@/services/cms", () => ({
  listCmsMedia: vi.fn(async () => ({ data: [] })),
  uploadCmsMedia: vi.fn(),
}));

beforeAll(() => {
  Object.assign(URL, {
    createObjectURL: vi.fn(() => "blob:preview-1"),
    revokeObjectURL: vi.fn(),
  });
});
beforeEach(() => vi.clearAllMocks());
afterEach(() => cleanup());

function renderCreate() {
  return render(
    <MemoryRouter initialEntries={["/commerce/catalog/products/new"]}>
      <Routes>
        <Route path="/commerce/catalog/products/new" element={<ProductEditorPage mode="create" />} />
        <Route path="/commerce/catalog/products/:productId" element={<div>Saved product page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("F1.1 single-page product editor — variable product create flow", () => {
  it("generates variants, stages a thumbnail, posts opening stock and saves a draft in one pass", async () => {
    renderCreate();
    fireEvent.change(await screen.findByLabelText("Product name *"), { target: { value: "F11 Tee" } });
    fireEvent.click(screen.getByRole("radio", { name: /Variable product/ }));

    const variants = screen.getByTestId("variant-manager");
    for (const attr of ["1", "2"]) {
      fireEvent.change(within(variants).getByLabelText("Add variant option"), { target: { value: attr } });
      fireEvent.click(within(variants).getByRole("button", { name: "+ Add option" }));
    }
    fireEvent.click(within(within(variants).getByRole("group", { name: "Color variant values" })).getByRole("button", { name: "Black" }));
    fireEvent.click(within(within(variants).getByRole("group", { name: "Color variant values" })).getByRole("button", { name: "White" }));
    fireEvent.click(within(within(variants).getByRole("group", { name: "Size variant values" })).getByRole("button", { name: "S" }));
    fireEvent.click(within(within(variants).getByRole("group", { name: "Size variant values" })).getByRole("button", { name: "M" }));
    expect(within(variants).getByText(/4 combinations/)).toBeInTheDocument();
    expect(
      within(within(variants).getByRole("group", { name: "Color variant values" })).queryByRole("button", { name: /Navy/ }),
    ).toBeNull();

    fireEvent.change(within(variants).getByLabelText("SKU prefix"), { target: { value: "F11" } });
    fireEvent.change(within(variants).getByLabelText("Regular price"), { target: { value: "900" } });
    fireEvent.click(within(variants).getByRole("button", { name: "Generate variants" }));

    const skus = within(variants).getAllByLabelText("Variant SKU").map((el) => (el as HTMLInputElement).value);
    expect(skus).toEqual(["F11-BLACK-S", "F11-BLACK-M", "F11-WHITE-S", "F11-WHITE-M"]);

    // Regenerating the same selection must not duplicate rows.
    fireEvent.click(within(variants).getByRole("button", { name: "Generate variants" }));
    expect(within(variants).getAllByLabelText("Variant SKU")).toHaveLength(4);
    expect(within(variants).getByText(/nothing new to generate/)).toBeInTheDocument();

    fireEvent.change(within(variants).getAllByLabelText("Variant sale price")[0]!, { target: { value: "750" } });
    fireEvent.change(within(variants).getAllByLabelText("Opening stock")[0]!, { target: { value: "12" } });

    const file = new File(["png"], "front.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("Upload thumbnail image"), { target: { files: [file] } });
    expect(await screen.findByText("Not saved")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));

    await waitFor(() => expect(m.createProduct).toHaveBeenCalledTimes(1));
    const body = m.createProduct.mock.calls[0]![0] as unknown as {
      product_type: string;
      variants: Array<Record<string, unknown>>;
    };
    expect(body.product_type).toBe("variable");
    expect(body.variants).toHaveLength(4);
    expect(body.variants[0]).toMatchObject({
      sku: "F11-BLACK-S",
      price_amount_minor: 75000,
      compare_at_amount_minor: 90000,
      attribute_values: [
        { attribute_id: 1, attribute_option_id: 11, value_text: null },
        { attribute_id: 2, attribute_option_id: 21, value_text: null },
      ],
    });
    expect(body.variants.filter((v) => v.is_default)).toHaveLength(1);

    await waitFor(() => expect(m.uploadMedia).toHaveBeenCalledWith(99, file, expect.anything()));
    expect(m.reorderMedia).toHaveBeenCalledWith(99, [expect.objectContaining({ id: 900, is_primary: true })]);
    expect(m.createAdjustment).toHaveBeenCalledTimes(1);
    expect(m.createAdjustment).toHaveBeenCalledWith(
      expect.objectContaining({ warehouse_id: 4, product_variant_id: 500, quantity_delta: 12, reason_code: "opening_stock" }),
    );
    expect(m.transitionProduct).not.toHaveBeenCalled();
    expect(await screen.findByText("Saved product page")).toBeInTheDocument();
  }, 30000);

  it("blocks save and points to the section when validation fails", async () => {
    renderCreate();
    await screen.findByLabelText("Product name *");
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    expect(await screen.findAllByText(/Product name is required/)).not.toHaveLength(0);
    expect(m.createProduct).not.toHaveBeenCalled();
  });
});

describe("F1.1 single-page product editor — edit save", () => {
  it("only PATCHes variants whose fields changed", async () => {
    render(
      <MemoryRouter initialEntries={["/commerce/catalog/products/42"]}>
        <Routes>
          <Route path="/commerce/catalog/products/:productId" element={<ProductEditorPage />} />
        </Routes>
      </MemoryRouter>,
    );
    const variants = await screen.findByTestId("variant-manager");
    await waitFor(() => expect(within(variants).getAllByLabelText("Variant SKU")).toHaveLength(2));

    fireEvent.change(within(variants).getAllByLabelText("Variant sale price")[1]!, { target: { value: "750" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(m.updateProduct).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(m.getProduct).toHaveBeenCalledTimes(2));
    expect(m.updateVariant).toHaveBeenCalledTimes(1);
    expect(m.updateVariant).toHaveBeenCalledWith(
      42,
      8,
      expect.objectContaining({ price_amount_minor: 75000, compare_at_amount_minor: 90000 }),
    );
  }, 30000);
});
