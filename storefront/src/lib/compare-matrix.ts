import type { Product, ProductAttribute } from "@/types/catalog";

export type CompareCell = {
  value: string | null;
  missing: boolean;
};

export type CompareRow = {
  key: string;
  label: string;
  cells: CompareCell[];
  /** True when at least two non-missing values differ */
  differs: boolean;
};

function attrMap(product: Product): Map<string, ProductAttribute> {
  const map = new Map<string, ProductAttribute>();
  for (const attr of product.attributes) map.set(attr.key, attr);
  return map;
}

/** Build aligned attribute rows. Missing specs stay null — never invent values. */
export function buildCompareMatrix(products: Product[]): CompareRow[] {
  const labelByKey = new Map<string, string>();
  for (const product of products) {
    for (const attr of product.attributes) {
      if (!labelByKey.has(attr.key)) labelByKey.set(attr.key, attr.label);
    }
  }

  const keys = [...labelByKey.keys()].sort((a, b) =>
    (labelByKey.get(a) ?? a).localeCompare(labelByKey.get(b) ?? b),
  );

  const maps = products.map(attrMap);

  return keys.map((key) => {
    const cells: CompareCell[] = maps.map((map) => {
      const attr = map.get(key);
      if (!attr) return { value: null, missing: true };
      return { value: attr.value, missing: false };
    });
    const present = cells.filter((c) => !c.missing).map((c) => c.value);
    const differs = present.length >= 2 && new Set(present).size > 1;
    return {
      key,
      label: labelByKey.get(key) ?? key,
      cells,
      differs,
    };
  });
}
