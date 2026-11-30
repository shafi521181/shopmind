export type ServerMeta = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from?: number | null;
  to?: number | null;
};

export type PaginatorPayload<T> = {
  data: T[];
  meta?: Partial<ServerMeta> & Record<string, unknown>;
  links?: unknown;
};

/** Normalize Laravel ResourceCollection + LengthAwarePaginator envelopes. */
export function unwrapPaginator<T>(payload: unknown): { rows: T[]; meta: ServerMeta } {
  if (!payload || typeof payload !== "object") {
    return emptyMeta();
  }

  const root = payload as Record<string, unknown>;
  let rows: T[] = [];
  let metaSource: Record<string, unknown> = {};

  if (Array.isArray(root.data)) {
    rows = root.data as T[];
    metaSource = (root.meta as Record<string, unknown>) ?? root;
  } else if (root.data && typeof root.data === "object") {
    const nested = root.data as Record<string, unknown>;
    if (Array.isArray(nested.data)) {
      rows = nested.data as T[];
      metaSource = (nested.meta as Record<string, unknown>) ?? (root.meta as Record<string, unknown>) ?? nested;
    }
  }

  const meta: ServerMeta = {
    current_page: Number(metaSource.current_page ?? 1),
    last_page: Number(metaSource.last_page ?? 1),
      per_page: Number(metaSource.per_page ?? (rows.length || 25)),
    total: Number(metaSource.total ?? rows.length),
    from: (metaSource.from as number | null | undefined) ?? null,
    to: (metaSource.to as number | null | undefined) ?? null,
  };

  return { rows, meta };
}

function emptyMeta<T = never>(): { rows: T[]; meta: ServerMeta } {
  return {
    rows: [],
    meta: { current_page: 1, last_page: 1, per_page: 25, total: 0, from: null, to: null },
  };
}
