/**
 * Shared Laravel API contracts mirrored for admin (Phase 28).
 * Keep in sync with storefront/src/types/contracts.ts and docs/architecture/api-conventions.md.
 */

export type ApiEnvelope<T> = {
  data: T;
  meta?: Record<string, unknown>;
  links?: Record<string, unknown>;
};

export type MoneyContract = {
  amount_minor: number;
  currency_code: string;
  formatted?: string;
};

export type ApiErrorContract = {
  message: string;
  code?: string;
  errors?: Record<string, string[]>;
};

/** Staff paginate via ApiResponse::data($paginator) → nested data.data[] */
export type NestedPaginator<T> = {
  data: T[];
  current_page?: number;
  last_page?: number;
  per_page?: number;
  total?: number;
};
