import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AttributesPage } from "@/features/catalog/AttributesPage";
import { AttributeValuesPage } from "@/features/catalog/attributes/AttributeValuesPage";

const m = vi.hoisted(() => {
  const attributes = [
    {
      id: 3,
      name: "Color",
      code: "color",
      type: "enum",
      input_type: "select",
      is_variant_axis: true,
      is_active: true,
      options: [
        { id: 31, value: "black", label: "Black", is_active: true },
        { id: 32, value: "white", label: "White", is_active: true },
        { id: 33, value: "navy", label: "Navy", is_active: false },
      ],
    },
    { id: 4, name: "Care notes", code: "care_notes", type: "text", input_type: "text", is_active: true, options: [] },
  ];
  return {
    attributes,
    listAttributes: vi.fn(async () => ({
      data: attributes,
      meta: { current_page: 1, last_page: 1, per_page: 25, total: attributes.length },
    })),
    createAttribute: vi.fn(async (body: { name: string }) => ({ data: { id: 30, name: body.name, type: "enum", options: [] } })),
    updateAttribute: vi.fn(async () => ({ data: { id: 3 } })),
    listAttributeValues: vi.fn(async () => ({
      data: {
        attribute: { id: 9, code: "material", name: "Material", type: "enum", is_variant_axis: true, is_active: true },
        values: [
          { id: 91, attribute_id: 9, value: "cotton", label: "Cotton", label_translations: { bn: "সুতি" }, sort_order: 0, is_active: true, products_count: 0, variants_count: 0 },
          { id: 92, attribute_id: 9, value: "leather", label: "Leather", label_translations: null, sort_order: 1, is_active: true, products_count: 2, variants_count: 3 },
        ],
      },
    })),
    createAttributeValue: vi.fn(async (_id: number, body: { label: string }) => ({
      data: { id: 93, attribute_id: 9, value: "silk", label: body.label, label_translations: null, sort_order: 2, is_active: true, products_count: null, variants_count: null },
    })),
    updateAttributeValue: vi.fn(async (_id: number, valueId: number, body: { label?: string; is_active?: boolean }) => ({
      data: {
        id: valueId,
        attribute_id: 9,
        value: valueId === 91 ? "cotton" : "leather",
        label: body.label ?? (valueId === 91 ? "Cotton" : "Leather"),
        label_translations: null,
        sort_order: 0,
        is_active: body.is_active ?? true,
        products_count: null,
        variants_count: null,
      },
    })),
    reorderAttributeValues: vi.fn(async () => ({ data: [] })),
    deleteAttributeValue: vi.fn(async () => ({})),
  };
});

vi.mock("@/context/UiContext", () => {
  const ui = { pushToast: vi.fn() };
  return { useUi: () => ui };
});

vi.mock("@/services/catalog", () => ({
  listAttributes: m.listAttributes,
  listAttributeGroups: vi.fn(async () => ({ data: [{ id: 1, code: "apparel", name: "Apparel", attributes_count: 1 }] })),
  createAttribute: m.createAttribute,
  updateAttribute: m.updateAttribute,
  deleteAttribute: vi.fn(),
  createAttributeGroup: vi.fn(),
  deleteAttributeGroup: vi.fn(),
  listAttributeValues: m.listAttributeValues,
  createAttributeValue: m.createAttributeValue,
  updateAttributeValue: m.updateAttributeValue,
  reorderAttributeValues: m.reorderAttributeValues,
  deleteAttributeValue: m.deleteAttributeValue,
}));

beforeEach(() => vi.clearAllMocks());
afterEach(() => cleanup());

function renderList() {
  return render(
    <MemoryRouter initialEntries={["/commerce/catalog/attributes"]}>
      <Routes>
        <Route path="/commerce/catalog/attributes" element={<AttributesPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderValues() {
  return render(
    <MemoryRouter initialEntries={["/commerce/catalog/attributes/9/values"]}>
      <Routes>
        <Route path="/commerce/catalog/attributes/:attributeId/values" element={<AttributeValuesPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("F1.2 attribute list", () => {
  it("shows value chips, free-text attributes without Manage values, and per-row actions", async () => {
    renderList();
    const chips = await screen.findByRole("list", { name: "Color values" });
    expect(within(chips).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Black", "White", "Navy"]);
    expect(within(chips).getByText("Navy")).toHaveAttribute("title", "Disabled");
    expect(screen.getByRole("link", { name: "Manage values for Color" })).toHaveAttribute(
      "href",
      "/commerce/catalog/attributes/3/values",
    );
    expect(screen.queryByRole("link", { name: "Manage values for Care notes" })).toBeNull();
    expect(screen.getByText(/Free text — typed per product/)).toBeInTheDocument();
  });

  it("creates an attribute from the side form and offers Manage values", async () => {
    renderList();
    await screen.findByRole("list", { name: "Color values" });
    fireEvent.change(screen.getByLabelText("Attribute name *"), { target: { value: "  Material " } });
    fireEvent.click(screen.getByRole("button", { name: "Save attribute" }));

    await waitFor(() => expect(m.createAttribute).toHaveBeenCalledTimes(1));
    expect(m.createAttribute).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Material", type: "enum", input_type: "select", is_variant_axis: true, attribute_group_id: null }),
    );
    const notice = await screen.findByRole("status");
    expect(within(notice).getByRole("link", { name: "Add its values →" })).toHaveAttribute("href", "/commerce/catalog/attributes/30/values");
    expect(screen.getByLabelText("Attribute name *")).toHaveValue("");
    expect(m.listAttributes.mock.calls.length).toBeGreaterThan(1);
  });

  it("blocks empty and duplicate names before calling the API", async () => {
    renderList();
    await screen.findByRole("list", { name: "Color values" });
    fireEvent.click(screen.getByRole("button", { name: "Save attribute" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Attribute name is required.");

    fireEvent.change(screen.getByLabelText("Attribute name *"), { target: { value: "color" } });
    fireEvent.click(screen.getByRole("button", { name: "Save attribute" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("An attribute named “Color” already exists.");
    expect(m.createAttribute).not.toHaveBeenCalled();
  });

  it("shows the API error when the server rejects a name", async () => {
    m.createAttribute.mockRejectedValueOnce(new Error("An attribute named “Fabric” already exists."));
    renderList();
    await screen.findByRole("list", { name: "Color values" });
    fireEvent.change(screen.getByLabelText("Attribute name *"), { target: { value: "Fabric" } });
    fireEvent.click(screen.getByRole("button", { name: "Save attribute" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Fabric");
    expect(screen.getByLabelText("Attribute name *")).toHaveValue("Fabric");
  });
});

describe("F1.2 attribute values page", () => {
  it("lists values with Bangla labels and only lets unused values be deleted", async () => {
    renderValues();
    const table = await screen.findByTestId("attribute-values-table");
    expect(screen.getByRole("heading", { name: "Material values" })).toBeInTheDocument();
    expect(within(table).getByText("সুতি")).toBeInTheDocument();
    expect(within(table).getByText("3 variants")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete Cotton" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete Leather" })).toBeNull();
  });

  it("adds a value, keeps the form ready for the next one, and blocks duplicates", async () => {
    renderValues();
    await screen.findByTestId("attribute-values-table");
    const input = screen.getByLabelText("Value name (English) *");

    fireEvent.change(input, { target: { value: "cotton" } });
    fireEvent.click(screen.getByRole("button", { name: "Add value" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("“Cotton” already exists for Material.");
    expect(m.createAttributeValue).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "Silk" } });
    fireEvent.change(screen.getByLabelText(/^Value name \(বাংলা\)/), { target: { value: "রেশম" } });
    fireEvent.click(screen.getByRole("button", { name: "Add value" }));
    await waitFor(() => expect(m.createAttributeValue).toHaveBeenCalledWith(9, { label: "Silk", label_translations: { bn: "রেশম" } }));
    expect(await screen.findByRole("button", { name: "Edit Silk" })).toBeInTheDocument();
    expect(input).toHaveValue("");
  });

  it("renames a value in place (same ID) and can disable a used value", async () => {
    renderValues();
    await screen.findByTestId("attribute-values-table");
    fireEvent.click(screen.getByRole("button", { name: "Edit Cotton" }));
    expect(screen.getByRole("heading", { name: "Edit value · Cotton" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Value name (English) *"), { target: { value: "Organic Cotton" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(m.updateAttributeValue).toHaveBeenCalledWith(9, 91, {
        label: "Organic Cotton",
        label_translations: { bn: "সুতি" },
        is_active: true,
      }),
    );
    expect(await screen.findByRole("button", { name: "Edit Organic Cotton" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Add new value to Material" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Disable Leather" }));
    await waitFor(() => expect(m.updateAttributeValue).toHaveBeenCalledWith(9, 92, { is_active: false }));
    expect(await screen.findByRole("button", { name: "Enable Leather" })).toBeInTheDocument();
  });

  it("reorders with keyboard-accessible move buttons", async () => {
    renderValues();
    await screen.findByTestId("attribute-values-table");
    expect(screen.getByRole("button", { name: "Move Cotton up" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Move Cotton down" }));
    await waitFor(() => expect(m.reorderAttributeValues).toHaveBeenCalledWith(9, [92, 91]));
    expect(screen.getByRole("button", { name: "Move Leather up" })).toBeDisabled();
  });
});
