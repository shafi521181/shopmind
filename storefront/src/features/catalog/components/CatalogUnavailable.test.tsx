import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CatalogUnavailable } from "./CatalogUnavailable";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

afterEach(() => {
  cleanup();
  refresh.mockReset();
});

describe("CatalogUnavailable", () => {
  it("announces the failure and retries by re-running the server render", () => {
    render(<CatalogUnavailable />);

    expect(screen.getByRole("alert").textContent).toContain("couldn’t load products");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
