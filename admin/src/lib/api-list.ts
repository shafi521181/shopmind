/** Normalize Laravel `{ data: T[] | { data: T[] } }` / paginator envelopes. */
export function unwrapList<T = Record<string, unknown>>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (!payload || typeof payload !== "object") return [];
  const root = payload as { data?: unknown };
  if (Array.isArray(root.data)) return root.data as T[];
  if (root.data && typeof root.data === "object") {
    const nested = root.data as { data?: unknown };
    if (Array.isArray(nested.data)) return nested.data as T[];
  }
  return [];
}

export function unwrapData<T>(payload: { data: T } | T): T {
  if (payload && typeof payload === "object" && "data" in (payload as object)) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

/** Convert major BDT string/number to minor units (paisa). */
export function toMinor(major: string | number): number {
  const n = typeof major === "number" ? major : Number.parseFloat(major);
  if (Number.isNaN(n)) return 0;
  return Math.round(n * 100);
}
