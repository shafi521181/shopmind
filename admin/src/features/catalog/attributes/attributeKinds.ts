import type { CatalogAttribute, Translations } from "@/services/catalog";

/** What a merchant picks in the simple form; maps onto the API's `type` / `input_type`. */
export type AttributeKind = "options" | "text" | "number" | "boolean";

export const ATTRIBUTE_KINDS: Array<{ id: AttributeKind; label: string; hint: string }> = [
  { id: "options", label: "List of values", hint: "e.g. Color → Black, White. Can create product variants." },
  { id: "text", label: "Free text", hint: "Typed per product, e.g. Care instructions." },
  { id: "number", label: "Number", hint: "e.g. Battery capacity (mAh)." },
  { id: "boolean", label: "Yes / No", hint: "e.g. Waterproof." },
];

export function kindOf(attribute: Pick<CatalogAttribute, "type">): AttributeKind {
  if (attribute.type === "text" || attribute.type === "number" || attribute.type === "boolean") return attribute.type;
  return "options";
}

export function kindLabel(kind: AttributeKind): string {
  return ATTRIBUTE_KINDS.find((k) => k.id === kind)?.label ?? kind;
}

export function kindPayload(kind: AttributeKind): { type: string; input_type: string } {
  switch (kind) {
    case "text":
      return { type: "text", input_type: "text" };
    case "number":
      return { type: "number", input_type: "number" };
    case "boolean":
      return { type: "boolean", input_type: "checkbox" };
    default:
      return { type: "enum", input_type: "select" };
  }
}

export function valuesPath(attributeId: number): string {
  return `/commerce/catalog/attributes/${attributeId}/values`;
}

export function hasValueList(attribute: Pick<CatalogAttribute, "type">): boolean {
  return kindOf(attribute) === "options";
}

/** Send `null` rather than an empty object so the API clears the translation. */
export function translationsPayload(bn: string): Translations | null {
  const text = bn.trim();
  return text ? { bn: text } : null;
}
