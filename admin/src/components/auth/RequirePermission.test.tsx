import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RequirePermission } from "./RequirePermission";

const granted = new Set<string>();

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    hasAnyPermission: (keys: string[]) => keys.some((key) => granted.has(key)),
  }),
}));

describe("RequirePermission", () => {
  it("blocks a direct visit when the staff member lacks every listed permission", () => {
    granted.clear();
    granted.add("tickets.manage");
    render(
      <RequirePermission anyOf={["settings.manage", "security.view"]}>
        <h1>System settings</h1>
      </RequirePermission>,
    );
    expect(screen.queryByRole("heading", { name: "System settings" })).not.toBeInTheDocument();
    expect(screen.getByText("Permission required")).toBeInTheDocument();
  });

  it("renders the page when any listed permission is granted", () => {
    granted.clear();
    granted.add("security.view");
    render(
      <RequirePermission anyOf={["settings.manage", "security.view"]}>
        <h1>System settings</h1>
      </RequirePermission>,
    );
    expect(screen.getByRole("heading", { name: "System settings" })).toBeInTheDocument();
  });
});
