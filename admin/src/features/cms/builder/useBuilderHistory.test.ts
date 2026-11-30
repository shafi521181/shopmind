import { describe, expect, it } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useBuilderHistory } from "@/features/cms/builder/useBuilderHistory";
import type { CmsSection } from "@/services/cms";

const s = (key: string, order = 0): CmsSection => ({
  key,
  type: "rich_text",
  sort_order: order,
  content: {},
});

describe("useBuilderHistory", () => {
  it("supports undo and redo", () => {
    const { result } = renderHook(() => useBuilderHistory([s("a")]));
    act(() => result.current.push([s("a"), s("b", 1)]));
    expect(result.current.sections).toHaveLength(2);
    expect(result.current.canUndo).toBe(true);
    act(() => result.current.undo());
    expect(result.current.sections).toHaveLength(1);
    expect(result.current.canRedo).toBe(true);
    act(() => result.current.redo());
    expect(result.current.sections).toHaveLength(2);
  });
});
