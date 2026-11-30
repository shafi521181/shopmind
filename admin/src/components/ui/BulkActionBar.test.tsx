import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BulkActionBar } from "@/components/ui/BulkActionBar";

describe("BulkActionBar", () => {
  it("renders selection count and actions", () => {
    const onExport = vi.fn();
    render(
      <BulkActionBar
        count={3}
        actions={[{ id: "export", label: "Export", onClick: onExport }]}
      />,
    );
    expect(screen.getByText("3 selected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export" })).toBeInTheDocument();
  });

  it("hides when count is zero", () => {
    const { container } = render(
      <BulkActionBar count={0} actions={[{ id: "x", label: "X", onClick: () => undefined }]} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
