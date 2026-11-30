import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProductCreatePage } from "@/features/catalog/ProductCreatePage";
import { ProductEditorPage } from "@/features/catalog/ProductEditorPage";
import { PRODUCT_SECTIONS } from "@/features/catalog/productSchema";
import { CategoriesPage } from "@/features/catalog/CategoriesPage";
import { BrandsPage } from "@/features/catalog/BrandsPage";
import { AttributesPage } from "@/features/catalog/AttributesPage";
import { WarehousesPage } from "@/features/inventory/WarehousesPage";
import { SuppliersPage } from "@/features/inventory/SuppliersPage";
import { CouponsPage } from "@/features/growth/CouponsPage";
import { ArticlesPage } from "@/features/cms/ArticlesPage";
import { CompaniesPage } from "@/features/b2b/CompaniesPage";
import { RolesPage } from "@/features/admin/RbacPages";

const mocks = vi.hoisted(() => ({
  createProduct: vi.fn(async () => ({ data: { id: 99, slug: "test-product" } })),
  updateProduct: vi.fn(async () => ({ data: { id: 42, slug: "existing-product", status: "draft" } })),
  transitionProduct: vi.fn(async () => ({ data: { id: 42, status: "published" } })),
  getProduct: vi.fn(async () => ({
    data: {
      id: 42,
      name: "Existing PIM Product",
      slug: "existing-pim-product",
      status: "draft",
      product_type: "variable",
      visibility: "catalog",
      summary: "Short summary",
      description: "Full description",
      brand_id: 1,
      category_id: 2,
      additional_category_ids: [],
      is_featured: true,
      search_visibility: true,
      tax_class: "vat-15",
      shipping_class: "standard",
      package_weight_grams: 400,
      length_mm: 100,
      width_mm: 80,
      height_mm: 40,
      is_fragile: false,
      warranty_months: 12,
      warranty_text: "12 mo",
      low_stock_threshold: 5,
      seo_title: "SEO Title",
      seo_description: "SEO Desc",
      seo_keywords: "seo, test",
      canonical_url: "https://shopmind.local/products/existing-pim-product",
      og_image_path: "catalog/og/initial.png",
      ai_recommendation_eligible: true,
      ai_content_status: "none",
      variants: [
        {
          id: 7,
          sku: "SKU-42",
          name: "Default",
          status: "active",
          is_default: true,
          price_amount_minor: 150000,
          compare_at_amount_minor: 180000,
          cost_amount_minor: 90000,
        },
      ],
      media: [],
      specifications: [],
      attribute_values: [],
      relations: [],
      inventory_balances: [],
    },
  })),
  createCategory: vi.fn(async () => ({ data: { id: 10 } })),
  updateCategory: vi.fn(async () => ({ data: { id: 10 } })),
  createBrand: vi.fn(async () => ({ data: { id: 20 } })),
  updateBrand: vi.fn(async () => ({ data: { id: 20 } })),
  createAttribute: vi.fn(async () => ({ data: { id: 30 } })),
  updateAttribute: vi.fn(async () => ({ data: { id: 30 } })),
  createWarehouse: vi.fn(async () => ({ data: { id: 40 } })),
  updateWarehouse: vi.fn(async () => ({ data: { id: 40 } })),
  createSupplier: vi.fn(async () => ({ data: { id: 50 } })),
  updateSupplier: vi.fn(async () => ({ data: { id: 50 } })),
  createCoupon: vi.fn(async () => ({ data: { id: 60 } })),
  updateCoupon: vi.fn(async () => ({ data: { id: 60 } })),
  createArticle: vi.fn(async () => ({ data: { id: 70, title: "Draft Article", slug: "draft-article", status: "draft" } })),
  updateArticle: vi.fn(async () => ({ data: { id: 70, title: "Draft Article", slug: "draft-article", status: "draft" } })),
  createCompany: vi.fn(async () => ({ data: { id: 80, name: "Acme Corp" } })),
  updateCompany: vi.fn(async () => ({ data: { id: 80, name: "Acme Corp" } })),
  createRbacRole: vi.fn(async () => ({ data: { id: 90 } })),
  updateRbacRole: vi.fn(async () => ({ data: { id: 90 } })),
}));

vi.mock("@/context/UiContext", () => {
  const ui = { pushToast: vi.fn() };
  return { useUi: () => ui };
});

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    hasPermission: () => true,
    hasAnyPermission: () => true,
  }),
}));

vi.mock("@/services/catalog", () => ({
  listBrands: vi.fn(async () => ({
    data: [{ id: 1, name: "Sony", slug: "sony", is_active: true, seo_title: "Sony SEO" }],
    meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 },
  })),
  listCategories: vi.fn(async () => ({
    data: [{ id: 2, name: "Audio", slug: "audio", is_active: true, sort_order: 1, seo_title: "Audio SEO" }],
    meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 },
  })),
  listAttributes: vi.fn(async () => ({
    data: [
      {
        id: 3,
        name: "Color",
        code: "color",
        type: "enum",
        input_type: "select",
        is_filterable: true,
        is_variant_axis: true,
        is_active: true,
        options: [{ id: 1, value: "black", label: "Black" }],
      },
    ],
    meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 },
  })),
  listAttributeGroups: vi.fn(async () => ({ data: [{ id: 1, name: "General" }] })),
  listProducts: vi.fn(async () => ({ data: { data: [] } })),
  getProduct: mocks.getProduct,
  createProduct: mocks.createProduct,
  updateProduct: mocks.updateProduct,
  transitionProduct: mocks.transitionProduct,
  syncSpecifications: vi.fn(async () => ({})),
  syncProductRelations: vi.fn(async () => ({})),
  syncAttributeValues: vi.fn(async () => ({})),
  updateVariant: vi.fn(async () => ({})),
  createVariant: vi.fn(async () => ({})),
  deleteVariant: vi.fn(async () => ({})),
  uploadMedia: vi.fn(async () => ({})),
  attachLibraryMedia: vi.fn(async () => ({})),
  updateCatalogMedia: vi.fn(async () => ({})),
  listCatalogMedia: vi.fn(async () => ({ data: { data: [] } })),
  reorderMedia: vi.fn(async () => ({})),
  deleteMedia: vi.fn(async () => ({})),
  duplicateProduct: vi.fn(async () => ({ data: { id: 100 } })),
  aiSuggestProduct: vi.fn(async () => ({ data: { available: false } })),
  variantPriceMinor: (v: { price_amount_minor?: number }) => v.price_amount_minor ?? 0,
  createCategory: mocks.createCategory,
  updateCategory: mocks.updateCategory,
  deleteCategory: vi.fn(),
  syncCategoryAttributes: vi.fn(async () => ({})),
  syncCategoryTemplates: vi.fn(async () => ({})),
  bulkCategoryVisibility: vi.fn(async () => ({})),
  getBrand: vi.fn(async () => ({
    data: { id: 1, name: "Sony", slug: "sony", is_active: true, seo_title: "Sony SEO" },
  })),
  createBrand: mocks.createBrand,
  updateBrand: mocks.updateBrand,
  deleteBrand: vi.fn(),
  bulkBrandVisibility: vi.fn(async () => ({})),
  createAttribute: mocks.createAttribute,
  updateAttribute: mocks.updateAttribute,
  deleteAttribute: vi.fn(),
  createAttributeGroup: vi.fn(),
  deleteAttributeGroup: vi.fn(),
}));

vi.mock("@/services/inventory", () => ({
  listWarehouses: vi.fn(async () => ({
    data: [{ id: 1, code: "DHK1", name: "Dhaka Hub", status: "active", address: "Tejgaon", bins: [] }],
  })),
  createWarehouse: mocks.createWarehouse,
  updateWarehouse: mocks.updateWarehouse,
  createBin: vi.fn(),
  listSuppliers: vi.fn(async () => ({
    data: {
      data: [{ id: 1, code: "SUP1", name: "Acme BD", status: "active", payment_terms: "Net 30" }],
      current_page: 1,
      last_page: 1,
      per_page: 25,
      total: 1,
    },
  })),
  getSupplier: vi.fn(async () => ({
    data: { id: 1, code: "SUP1", name: "Acme BD", status: "active", payment_terms: "Net 30", variants: [] },
  })),
  createSupplier: mocks.createSupplier,
  updateSupplier: mocks.updateSupplier,
  syncSupplierVariants: vi.fn(async () => ({})),
  lookupVariants: vi.fn(async () => ({ data: [{ id: 7, sku: "SKU-42", name: "Default" }] })),
  createAdjustment: vi.fn(async () => ({ data: { status: "posted" } })),
}));

vi.mock("@/services/marketing", () => ({
  listCoupons: vi.fn(async () => ({
    data: [
      {
        id: 1,
        code: "SAVE20",
        status: "active",
        discount_type: "fixed_off",
        discount_value: 20000,
        min_subtotal_amount_minor: 100000,
        max_discount_amount_minor: 20000,
      },
    ],
    meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 },
  })),
  listCampaigns: vi.fn(async () => ({ data: { data: [{ id: 5, name: "Eid Sale", status: "active" }] } })),
  getCoupon: vi.fn(async () => ({
    data: {
      id: 1,
      code: "SAVE20",
      status: "active",
      discount_type: "fixed_off",
      discount_value: 20000,
      min_subtotal_amount_minor: 100000,
      max_discount_amount_minor: 20000,
      campaign_id: 5,
    },
  })),
  createCoupon: mocks.createCoupon,
  updateCoupon: mocks.updateCoupon,
  toggleCoupon: vi.fn(),
  bulkCouponStatus: vi.fn(),
  approveCoupon: vi.fn(),
}));

vi.mock("@/services/cms", () => ({
  listArticles: vi.fn(async () => ({
    data: [{ id: 1, title: "Buying Guide", slug: "buying-guide", type: "buying_guide", locale: "en", status: "draft" }],
  })),
  createArticle: mocks.createArticle,
  updateArticle: mocks.updateArticle,
  submitArticle: vi.fn(),
  approveArticle: vi.fn(),
  publishArticle: vi.fn(),
  listCmsMedia: vi.fn(async () => ({ data: { data: [] } })),
}));

vi.mock("@/services/b2b", () => ({
  listCompanies: vi.fn(async () => ({
    data: [{ id: 1, name: "Northstar Corp", status: "active", billing_email: "ap@northstar.test", payment_terms_days: 30, credit_limit_amount_minor: 500000 }],
  })),
  getCompany: vi.fn(async () => ({
    data: { id: 1, name: "Northstar Corp", status: "active", tax_id: "TIN-99", billing_email: "ap@northstar.test", payment_terms_days: 30, credit_limit_amount_minor: 500000, contacts: [] },
  })),
  createCompany: mocks.createCompany,
  updateCompany: mocks.updateCompany,
  addCompanyContact: vi.fn(),
  setCompanyCreditLimit: vi.fn(),
}));

vi.mock("@/services/governance", () => ({
  fetchRbacRoles: vi.fn(async () => ({
    data: [
      {
        id: 2,
        name: "Catalog Editor",
        slug: "catalog-editor",
        is_system: false,
        users_count: 1,
        permissions: [{ id: 11, slug: "catalog.manage", name: "Manage catalog" }],
      },
    ],
  })),
  fetchPermissionCatalog: vi.fn(async () => ({
    data: {
      database_permissions: [
        { id: 11, slug: "catalog.manage", name: "Manage catalog" },
        { id: 12, slug: "orders.manage", name: "Manage orders" },
      ],
    },
  })),
  createRbacRole: mocks.createRbacRole,
  updateRbacRole: mocks.updateRbacRole,
  deleteRbacRole: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("F1 Create/Edit parity & anti-drift suite", () => {
  it("Product Create and Product Edit render the same single-page editor sections", async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={["/commerce/catalog/products/new"]}>
        <Routes>
          <Route path="/commerce/catalog/products/new" element={<ProductCreatePage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByTestId("product-editor");
    for (const section of PRODUCT_SECTIONS) {
      if (section.id === "variants") continue;
      expect(screen.getByTestId(`editor-section-${section.id}`)).toBeInTheDocument();
    }
    expect(screen.queryByTestId("editor-section-variants")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /Variable product/ }));
    expect(screen.getByTestId("editor-section-variants")).toBeInTheDocument();
    expect(screen.queryByTestId("editor-section-pricing")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save draft" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save & publish" })).toBeInTheDocument();
    unmount();

    render(
      <MemoryRouter initialEntries={["/commerce/catalog/products/42"]}>
        <Routes>
          <Route path="/commerce/catalog/products/:productId" element={<ProductEditorPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByTestId("product-editor")).toHaveAttribute("data-mode", "edit");
    for (const section of PRODUCT_SECTIONS) {
      if (section.id === "pricing") continue;
      expect(screen.getByTestId(`editor-section-${section.id}`)).toBeInTheDocument();
    }
    expect(screen.getByLabelText("Product name *")).toHaveValue("Existing PIM Product");
    expect(screen.getByText("catalog/og/initial.png")).toBeInTheDocument();
    expect(screen.getByLabelText("Variant regular price")).toHaveValue("1800");
    expect(screen.getByLabelText("Variant sale price")).toHaveValue("1500");
  }, 30000);

  it("Product Create submits full PIM payload including variants, shipping, SEO, and AI eligibility", async () => {
    render(
      <MemoryRouter initialEntries={["/commerce/catalog/products/new"]}>
        <Routes>
          <Route path="/commerce/catalog/products/new" element={<ProductCreatePage />} />
          <Route path="/commerce/catalog/products/:productId" element={<div>Created Product</div>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(await screen.findByLabelText("Product name *"), {
      target: { value: "Unified PIM Watch" },
    });
    fireEvent.change(screen.getByLabelText("SKU *"), { target: { value: "WATCH-F1-01" } });
    fireEvent.change(screen.getByLabelText("Regular price (BDT) *"), { target: { value: "2500" } });
    fireEvent.change(screen.getByLabelText("Tax class"), { target: { value: "standard" } });
    fireEvent.change(screen.getByLabelText("Warranty (months)"), { target: { value: "18" } });
    fireEvent.click(screen.getByRole("button", { name: "Use URL" }));
    fireEvent.change(screen.getByLabelText("Social share (OG) image URL"), {
      target: { value: "catalog/og/watch.jpg" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));

    await waitFor(() => {
      expect(mocks.createProduct).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Unified PIM Watch",
          tax_class: "standard",
          warranty_months: 18,
          og_image_path: "catalog/og/watch.jpg",
          ai_recommendation_eligible: true,
          variants: [
            expect.objectContaining({
              sku: "WATCH-F1-01",
              price_amount_minor: 250000,
              compare_at_amount_minor: null,
            }),
          ],
        }),
      );
    });
    expect(await screen.findByText("Created Product")).toBeInTheDocument();
  }, 30000);

  it("Categories, Brands, and Attributes share full Create & Edit fields via shared forms", async () => {
    const catRender = render(
      <MemoryRouter>
        <CategoriesPage />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "+ Add category" }));
    expect(screen.getByLabelText("SEO title")).toBeInTheDocument();
    expect(screen.getByLabelText("Sort order")).toBeInTheDocument();
    expect(screen.getByLabelText("Show on homepage")).toBeInTheDocument();
    expect(screen.getByLabelText("Upload Category image")).toBeInTheDocument();
    catRender.unmount();

    const brandRender = render(
      <MemoryRouter>
        <BrandsPage />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "+ Add brand" }));
    expect(screen.getByLabelText("Upload Brand logo")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Use URL" })).toBeInTheDocument();
    expect(screen.getByLabelText("Website URL")).toBeInTheDocument();
    expect(screen.getByLabelText("SEO keywords")).toBeInTheDocument();
    brandRender.unmount();

    render(
      <MemoryRouter>
        <AttributesPage />
      </MemoryRouter>,
    );
    expect(await screen.findByRole("heading", { name: "Add new attribute" })).toBeInTheDocument();
    expect(screen.getByLabelText("Attribute name *")).toHaveValue("");
    expect(screen.getByLabelText("Attribute type")).toBeInTheDocument();
    expect(screen.getByLabelText("Group (optional)")).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Edit Color" }));
    expect(screen.getByRole("heading", { name: "Edit attribute · Color" })).toBeInTheDocument();
    expect(screen.getByLabelText("Attribute name *")).toHaveValue("Color");
    expect(screen.getByLabelText("Attribute type")).toHaveValue("options");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeInTheDocument();
  });

  it("Warehouses, Suppliers, and Coupons expose matching Create & Edit fields (including major BDT on Coupons)", async () => {
    const whRender = render(
      <MemoryRouter>
        <WarehousesPage />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "+ Add warehouse" }));
    expect(screen.getByLabelText("Address")).toBeInTheDocument();
    expect(screen.getByLabelText("Default warehouse")).toBeInTheDocument();
    whRender.unmount();

    const supRender = render(
      <MemoryRouter>
        <SuppliersPage />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "+ Add supplier" }));
    expect(screen.getByLabelText("Payment terms")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "+ Link variant" })).toBeInTheDocument();
    supRender.unmount();

    render(
      <MemoryRouter>
        <CouponsPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("SAVE20")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "View / Edit" }));
    expect(await screen.findByLabelText("Min subtotal (BDT)")).toHaveValue(1000);
    expect(screen.getByLabelText("Max discount (BDT)")).toHaveValue(200);
  });

  it("Articles, B2B Companies, and RBAC Roles share Create & Edit parity and RBAC sends permission_ids", async () => {
    const artRender = render(
      <MemoryRouter>
        <ArticlesPage />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "+ New article" }));
    expect(screen.getByLabelText("SEO Keywords")).toBeInTheDocument();
    expect(screen.getByLabelText("Upload OG image")).toBeInTheDocument();
    expect(screen.getByLabelText("Upload Hero image")).toBeInTheDocument();
    artRender.unmount();

    const compRender = render(
      <MemoryRouter>
        <CompaniesPage />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByText("Northstar Corp"));
    expect(await screen.findByLabelText("Company name *")).toHaveValue("Northstar Corp");
    expect(screen.getByLabelText("Billing email")).toHaveValue("ap@northstar.test");
    compRender.unmount();

    render(
      <MemoryRouter>
        <RolesPage />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "+ Create custom role" }));
    fireEvent.change(screen.getByLabelText("Role name *"), { target: { value: "Merchandiser" } });
    fireEvent.click(screen.getByLabelText(/catalog\.manage/i));
    fireEvent.click(screen.getByRole("button", { name: "Create role" }));

    await waitFor(() => {
      expect(mocks.createRbacRole).toHaveBeenCalledWith({
        name: "Merchandiser",
        description: null,
        permission_ids: [11],
      });
    });
  });
});
