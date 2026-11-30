import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Sidebar } from "@/components/shell/Sidebar";
import { TopNav } from "@/components/shell/TopNav";
import { navigationGroups } from "@/config/navigation";
import { UiProvider } from "@/context/UiContext";

const auth = vi.hoisted(() => ({ permissions: [] as string[] }));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: 1, name: "Ayesha Rahman", email: "a@example.test", staff_role: "admin", permissions: auth.permissions },
    hasPermission: (p: string) => auth.permissions.includes(p),
    hasAnyPermission: (ps: string[]) => ps.some((p) => auth.permissions.includes(p)),
    logout: vi.fn(),
  }),
}));

const ADMIN = [
  ...new Set(
    navigationGroups.flatMap((g) => [
      ...g.entries.flatMap((e) => [...(e.access?.anyOf ?? []), ...(e.access?.allOf ?? [])]),
      ...g.secondary.flatMap((s) => [...(s.access.anyOf ?? []), ...(s.access.allOf ?? [])]),
    ]),
  ),
];

function Where() {
  const l = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output data-testid="location">{`${l.pathname}${l.search}${l.hash}`}</output>
      <button type="button" data-testid="table-sync" onClick={() => navigate(`${l.pathname}?orders_page=2`, { replace: true })} />
    </>
  );
}

function renderShell(path: string, withTopNav = false) {
  return render(
    <UiProvider>
      <MemoryRouter initialEntries={[path]}>
        {withTopNav ? <TopNav notifications={[]} /> : null}
        <Sidebar />
        <Where />
      </MemoryRouter>
    </UiProvider>,
  );
}

const desktop = () => within(screen.getByRole("complementary", { name: "Sidebar" }));

beforeEach(() => {
  auth.permissions = ADMIN;
  window.localStorage.clear();
  window.sessionStorage.clear();
});
afterEach(() => cleanup());

// Full-shell renders in this file measured 6.8s and 7.5s during a serial admin suite.
// The 5s default expires before those two assertions finish. 15s covers the measured time.
describe("Sidebar", { timeout: 15_000 }, () => {
  it("renders the 17 approved groups for Admin and auto-opens only the active group", () => {
    renderShell("/commerce/catalog/products/new");
    const nav = desktop();
    const groupButtons = nav.getAllByRole("button", { expanded: false }).concat(nav.getAllByRole("button", { expanded: true }));
    expect(groupButtons).toHaveLength(17);
    expect(nav.getByRole("button", { name: "Products & Catalog" })).toHaveAttribute("aria-expanded", "true");
    expect(nav.getByRole("button", { name: "Orders & Fulfillment" })).toHaveAttribute("aria-expanded", "false");
    expect(nav.getByRole("link", { name: "Add Product" })).toHaveAttribute("aria-current", "page");
    expect(nav.getByRole("link", { name: "All Products" })).not.toHaveAttribute("aria-current");
  });

  it("highlights Products for the product editor and Attributes & Values for attribute values", () => {
    renderShell("/commerce/catalog/products/42");
    expect(desktop().getByRole("link", { name: "All Products" })).toHaveAttribute("aria-current", "page");
    cleanup();
    renderShell("/commerce/catalog/attributes/3/values");
    expect(desktop().getByRole("link", { name: "Attributes & Values" })).toHaveAttribute("aria-current", "page");
  });

  it("lists the Visual Page Builder only while a page is open in it", () => {
    renderShell("/content/cms/visual/9");
    const builder = desktop().getByRole("link", { name: "Visual Page Builder" });
    expect(builder).toHaveAttribute("aria-current", "page");
    expect(builder).toHaveAttribute("href", "/content/cms/visual/9");
    cleanup();
    renderShell("/content/cms");
    expect(desktop().queryByRole("link", { name: "Visual Page Builder" })).toBeNull();
  });

  it("toggles groups, keeps gaps out of navigation and persists expansion for the session", () => {
    renderShell("/");
    const orders = desktop().getByRole("button", { name: "Orders & Fulfillment" });
    fireEvent.click(orders);
    expect(orders).toHaveAttribute("aria-expanded", "true");
    expect(desktop().getByRole("link", { name: "Pending Orders" })).toHaveAttribute("href", "/commerce/orders?orders_status=placed");
    expect(desktop().queryByText("Shipments & Tracking")).toBeNull();
    expect(JSON.parse(window.sessionStorage.getItem("shopmind.admin.nav.expanded") ?? "{}")).toMatchObject({ orders: true });

    cleanup();
    renderShell("/");
    expect(desktop().getByRole("button", { name: "Orders & Fulfillment" })).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(desktop().getByRole("button", { name: "Orders & Fulfillment" }));
    expect(desktop().queryByRole("link", { name: "Pending Orders" })).toBeNull();
  });

  it("navigates from a submenu link and moves the active highlight", () => {
    renderShell("/");
    fireEvent.click(desktop().getByRole("button", { name: "Point of Sale (POS)" }));
    fireEvent.click(desktop().getByRole("link", { name: "New Sale" }));
    expect(screen.getByTestId("location").textContent).toBe("/commerce/pos/checkout");
    expect(desktop().getByRole("link", { name: "New Sale" })).toHaveAttribute("aria-current", "page");
  });

  it("filters groups and items by effective permissions", () => {
    auth.permissions = ["admin.access", "orders.manage", "crm.view", "tickets.manage", "pos.operate"];
    renderShell("/");
    const nav = desktop();
    expect(nav.queryByRole("button", { name: "Marketing & Growth" })).toBeNull();
    expect(nav.queryByRole("button", { name: "Finance" })).toBeNull();
    fireEvent.click(nav.getByRole("button", { name: "Point of Sale (POS)" }));
    expect(nav.getByRole("link", { name: "New Sale" })).toBeInTheDocument();
    expect(nav.queryByRole("link", { name: "POS Returns" })).toBeNull();
  });

  it("searches menu items with RBAC and navigates on Enter", () => {
    renderShell("/");
    const input = desktop().getByRole("searchbox", { name: "Search menu" });
    fireEvent.change(input, { target: { value: "coupon" } });
    const results = desktop().getByRole("region", { name: "Menu search results" });
    expect(within(results).getByRole("link", { name: /Coupons\s*Marketing & Growth/ })).toBeInTheDocument();
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByTestId("location").textContent).toBe("/growth/promotions/coupons");

    cleanup();
    auth.permissions = ["admin.access", "orders.manage"];
    renderShell("/");
    fireEvent.change(desktop().getByRole("searchbox", { name: "Search menu" }), { target: { value: "coupon" } });
    expect(desktop().getByText(/No menu items match/)).toBeInTheDocument();
  });

  it("shows group tooltips in collapsed mode and expands on click", () => {
    window.localStorage.setItem("shopmind.admin.nav.collapsed", "1");
    renderShell("/");
    const aside = screen.getByRole("complementary", { name: "Sidebar" });
    expect(aside).toHaveAttribute("data-collapsed", "true");
    const finance = within(aside).getByRole("button", { name: "Finance" });
    fireEvent.mouseEnter(finance);
    expect(screen.getByRole("tooltip")).toHaveTextContent("Finance");
    fireEvent.click(finance);
    expect(aside).toHaveAttribute("data-collapsed", "false");
    expect(within(aside).getByRole("button", { name: "Finance" })).toHaveAttribute("aria-expanded", "true");
    expect(window.localStorage.getItem("shopmind.admin.nav.collapsed")).toBe("0");
  });

  it("opens the mobile drawer with focus management, Escape and close-on-navigate", async () => {
    renderShell("/", true);
    const trigger = screen.getByRole("button", { name: "Open navigation" });
    trigger.focus();
    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Navigation" });
    expect(within(dialog).getByRole("searchbox", { name: "Search menu" })).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Navigation" })).toBeNull();
    expect(trigger).toHaveFocus();
    expect(document.body.style.overflow).toBe("");

    fireEvent.click(trigger);
    const again = screen.getByRole("dialog", { name: "Navigation" });
    fireEvent.click(within(again).getByRole("button", { name: "Finance" }));
    await act(async () => {
      fireEvent.click(within(again).getByRole("link", { name: "Transactions" }));
    });
    expect(screen.getByTestId("location").textContent).toBe("/finance/transactions");
    expect(screen.queryByRole("dialog", { name: "Navigation" })).toBeNull();
  });

  it("keeps the drawer open while a page syncs its URL with a replace navigation", () => {
    renderShell("/commerce/orders", true);
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    fireEvent.click(screen.getByTestId("table-sync"));
    expect(screen.getByTestId("location").textContent).toBe("/commerce/orders?orders_page=2");
    expect(screen.getByRole("dialog", { name: "Navigation" })).toBeInTheDocument();
  });

  it("traps Tab focus inside the drawer", () => {
    renderShell("/", true);
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    const dialog = screen.getByRole("dialog", { name: "Navigation" });
    const focusables = dialog.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input");
    const last = focusables[focusables.length - 1] as HTMLElement;
    last.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(focusables[0]).toHaveFocus();
  });
});

describe("TopNav", () => {
  it("shows the current section trail and a working collapse toggle", () => {
    renderShell("/commerce/orders?orders_status=placed", true);
    const trail = screen.getByRole("navigation", { name: "Current section" });
    expect(within(trail).getByRole("link", { name: "Orders & Fulfillment" })).toHaveAttribute("href", "/commerce/orders");
    expect(within(trail).getByText("Pending Orders")).toHaveAttribute("aria-current", "page");

    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar", expanded: true }));
    expect(screen.getByRole("complementary", { name: "Sidebar" })).toHaveAttribute("data-collapsed", "true");
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
  });
});
