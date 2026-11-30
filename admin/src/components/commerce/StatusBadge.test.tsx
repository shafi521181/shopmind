import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusBadge } from "@/components/commerce/StatusBadge";

describe("StatusBadge", () => {
  it("renders explicit status text", () => {
    render(<StatusBadge status="published" />);
    expect(screen.getByText("published")).toBeInTheDocument();
  });
});
