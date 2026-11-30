/**
 * Normalize Laravel pagination envelopes:
 * - Resource collection: { data: T[], meta, links }
 * - ApiResponse::data($paginator): { data: { data: T[], ... } }
 * - Plain array: T[]
 */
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

export type PaginationMeta = {
  current_page?: number;
  last_page?: number;
  per_page?: number;
  total?: number;
};

export function unwrapPaginationMeta(payload: unknown): PaginationMeta {
  if (!payload || typeof payload !== "object") return {};
  const root = payload as { meta?: PaginationMeta; data?: { current_page?: number; last_page?: number; per_page?: number; total?: number } };
  if (root.meta) return root.meta;
  if (root.data && typeof root.data === "object") {
    return {
      current_page: root.data.current_page,
      last_page: root.data.last_page,
      per_page: root.data.per_page,
      total: root.data.total,
    };
  }
  return {};
}
