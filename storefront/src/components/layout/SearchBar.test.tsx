import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

import { SearchBar } from "./SearchBar";

describe("SearchBar", () => {
  it("encodes a Bangla query and ignores an empty submit", () => {
    push.mockReset();
    render(<SearchBar />);
    const input = screen.getByRole("combobox", { name: "Search products" });

    fireEvent.change(input, { target: { value: "  শাড়ি  " } });
    fireEvent.submit(input.closest("form")!);
    expect(push).toHaveBeenCalledWith(`/search?q=${encodeURIComponent("শাড়ি")}`);

    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.submit(input.closest("form")!);
    expect(push).toHaveBeenLastCalledWith("/search");
  });
});
