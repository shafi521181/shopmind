import type { ConciergeComparison, ConciergeMessage, ConciergeProduct, ConciergeVariant } from "./types";

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function minor(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function parseProducts(value: unknown): ConciergeProduct[] {
  if (!Array.isArray(value)) return [];
  const products: ConciergeProduct[] = [];
  for (const item of value) {
    const row = asRecord(item);
    if (!row) continue;
    const id = Number(row.id);
    const title = text(row.title) ?? text(row.name);
    if (!Number.isFinite(id) || id <= 0 || !title) continue;
    const category = asRecord(row.category);
    const variants: ConciergeVariant[] = [];
    if (Array.isArray(row.variants)) {
      for (const variant of row.variants) {
        const card = asRecord(variant);
        if (!card) continue;
        const variantId = Number(card.id);
        if (!Number.isFinite(variantId) || variantId <= 0) continue;
        variants.push({
          id: variantId,
          name: text(card.name) ?? text(card.sku) ?? `Variant ${variantId}`,
          sku: text(card.sku) ?? undefined,
          priceAmountMinor: minor(card.price_amount_minor),
          currency: text(card.currency_code) ?? "BDT",
          availability: text(card.availability),
          matchesRequest: card.matches_request === true,
        });
      }
    }
    products.push({
      id,
      title,
      slug: text(row.slug),
      priceAmountMinor: minor(row.price_amount_minor) ?? minor(row.default_price_amount_minor),
      compareAtAmountMinor: minor(row.compare_at_amount_minor),
      currency: text(row.currency_code) ?? "BDT",
      availability: text(row.availability),
      imageUrl: text(row.image_url),
      imageAlt: text(row.image_alt),
      category: category ? text(category.name) : null,
      variants,
    });
  }
  return products;
}

export function parseComparison(value: unknown): ConciergeComparison | null {
  const row = asRecord(value);
  if (!row) return null;
  const rows: ConciergeComparison["rows"] = [];
  if (Array.isArray(row.attributes)) {
    for (const attribute of row.attributes) {
      const item = asRecord(attribute);
      if (!item) continue;
      const label = text(item.attribute);
      const values = asRecord(item.values);
      if (!label || !values) continue;
      const rendered = Object.values(values).filter((entry): entry is string => typeof entry === "string" && entry.trim() !== "");
      if (rendered.length === 0) continue;
      rows.push({ attribute: label, values: rendered });
    }
  }
  return {
    disclaimer: text(row.disclaimer) ?? "Comparison uses verified catalog attributes only.",
    rows,
  };
}

export function parseHistory(data: unknown): ConciergeMessage[] {
  const session = asRecord(data);
  const raw = session && Array.isArray(session.messages) ? session.messages : [];
  return raw.flatMap((item) => {
    const row = asRecord(item);
    if (!row) return [];
    const role = row.role === "user" || row.role === "assistant" ? row.role : null;
    const content = text(row.content);
    if (!role || !content) return [];
    return [{
      id: String(row.id ?? `${role}-${content.slice(0, 12)}`),
      role,
      content,
      products: [],
    }];
  });
}

export function followUps(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim() !== "").slice(0, 4);
}
