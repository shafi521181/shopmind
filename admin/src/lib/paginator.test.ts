import { describe, expect, it } from "vitest";
import { unwrapPaginator } from "@/lib/paginator";

describe("unwrapPaginator", () => {
  it("reads Laravel resource collection pagination", () => {
    const result = unwrapPaginator<{ id: number }>({
      data: [{ id: 1 }, { id: 2 }],
      meta: { current_page: 2, last_page: 5, per_page: 10, total: 42 },
    });
    expect(result.rows).toHaveLength(2);
    expect(result.meta.current_page).toBe(2);
    expect(result.meta.total).toBe(42);
  });

  it("reads nested LengthAwarePaginator under data", () => {
    const result = unwrapPaginator<{ id: number }>({
      data: {
        current_page: 1,
        last_page: 3,
        per_page: 25,
        total: 60,
        data: [{ id: 9 }],
      },
    });
    expect(result.rows[0]?.id).toBe(9);
    expect(result.meta.last_page).toBe(3);
  });
});
