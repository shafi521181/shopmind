import { describe, expect, it } from "vitest";
import { isNavActive, primaryNav } from "./navigation";

describe("canonical primaryNav", () => {
  it("includes Shop through Brands and excludes AI studio labels", () => {
    const labels = primaryNav.map((i) => i.label);
    expect(labels).toEqual([
      "Shop",
      "Categories",
      "New Arrivals",
      "Featured",
      "Deals",
      "Brands",
    ]);
    expect(labels.join(" ")).not.toMatch(/Storefront|Collections|Catalog Studio/i);
  });
});

describe("isNavActive", () => {
  it("matches prefix routes", () => {
    expect(isNavActive("/shop", "", { id: "shop", label: "Shop", href: "/shop", match: "prefix" })).toBe(true);
    expect(
      isNavActive("/shop/foo", "", {
        id: "shop",
        label: "Shop",
        href: "/shop",
        match: "prefix",
      }),
    ).toBe(true);
  });

  it("does not mark unrelated paths active", () => {
    expect(
      isNavActive("/deals", "", {
        id: "shop",
        label: "Shop",
        href: "/shop",
        match: "prefix",
      }),
    ).toBe(false);
  });

  it("activates New Arrivals / Best Sellers query links without marking Shop", () => {
    const newest = primaryNav.find((i) => i.id === "new-arrivals")!;
    const best = primaryNav.find((i) => i.id === "best-sellers")!;
    const shop = primaryNav.find((i) => i.id === "shop")!;

    expect(newest.href).toBe("/shop?sort=newest");
    expect(best.href).toBe("/shop?sort=best_selling");
    expect(isNavActive("/shop", "?sort=newest", newest)).toBe(true);
    expect(isNavActive("/shop", "?sort=best_selling", best)).toBe(true);
    expect(isNavActive("/shop", "?sort=newest", shop)).toBe(false);
    expect(isNavActive("/shop", "?sort=best_selling", shop)).toBe(false);
    expect(isNavActive("/shop", "", shop)).toBe(true);
  });
});
