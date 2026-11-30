import type { EditorSectionId } from "@/features/catalog/product-editor/model";

/**
 * Sections of the single-page product editor, shared by create and edit.
 * Both modes must render every section (anti-drift tests assert this).
 */
export const PRODUCT_SECTIONS: Array<{ id: EditorSectionId; label: string; column: "main" | "sidebar" }> = [
  { id: "info", label: "Product information", column: "main" },
  { id: "images", label: "Images", column: "main" },
  { id: "pricing", label: "Price & stock", column: "main" },
  { id: "variants", label: "Variants", column: "main" },
  { id: "description", label: "Description", column: "main" },
  { id: "attributes", label: "Attributes", column: "main" },
  { id: "shipping", label: "Shipping & warranty", column: "main" },
  { id: "advanced", label: "Advanced", column: "main" },
  { id: "status", label: "Status", column: "sidebar" },
  { id: "category", label: "Categories & tags", column: "sidebar" },
  { id: "seo", label: "SEO", column: "sidebar" },
];

/** Old tabbed-editor deep links (`?tab=media`) map onto the new sections. */
export function legacyTabToSection(tab: string, productType: string): EditorSectionId {
  const priceSection: EditorSectionId = productType === "variable" ? "variants" : "pricing";
  switch (tab) {
    case "basic":
      return "info";
    case "pricing":
    case "inventory":
      return priceSection;
    case "variants":
      return productType === "variable" ? "variants" : "pricing";
    case "media":
      return "images";
    case "shipping":
      return "shipping";
    case "seo":
      return "seo";
    case "specs":
    case "merch":
    case "ai":
      return "advanced";
    default:
      return (PRODUCT_SECTIONS.find((s) => s.id === tab)?.id ?? "info") as EditorSectionId;
  }
}
