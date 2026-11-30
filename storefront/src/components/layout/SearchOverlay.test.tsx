import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

import { SearchOverlay } from "./SearchOverlay";

describe("SearchOverlay", () => {
  afterEach(() => cleanup());

  it("opens a focused dialog and closes from the control or Escape", () => {
    const onClose = vi.fn();
    render(<SearchOverlay open onClose={onClose} />);

    expect(screen.getByRole("dialog", { name: "Search" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Search products" })).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.click(screen.getByRole("button", { name: "Close search" }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("wraps Tab and Shift+Tab inside the dialog", () => {
    render(<SearchOverlay open onClose={vi.fn()} />);
    const field = screen.getByRole("combobox", { name: "Search products" });
    const close = screen.getByRole("button", { name: "Close search" });

    close.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(field).toHaveFocus();

    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(close).toHaveFocus();
  });
});
