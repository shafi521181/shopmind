import { describe, expect, it } from "vitest";
import { dealsDesignChrome } from "@/data/fixtures/deals-design-chrome";

describe("CAT-CLEAN-1 deals chrome", () => {
  it("exposes only non-transactional chrome keys", () => {
    expect(Object.keys(dealsDesignChrome)).toEqual(["hero", "categories", "ai", "catalog"]);
    expect(dealsDesignChrome.hero).not.toHaveProperty("floatSave");
    expect(dealsDesignChrome.hero).not.toHaveProperty("floatPrice");
    expect(dealsDesignChrome.hero).not.toHaveProperty("metrics");
    expect(dealsDesignChrome).not.toHaveProperty("flash");
    expect(dealsDesignChrome).not.toHaveProperty("vouchers");
    expect(dealsDesignChrome).not.toHaveProperty("bundles");
  });

  it("keeps design labels without price strings in chrome titles", () => {
    expect(dealsDesignChrome.hero.titleLead).toBeTruthy();
    expect(dealsDesignChrome.catalog.title).toBeTruthy();
    const serialized = JSON.stringify(dealsDesignChrome);
    expect(serialized).not.toMatch(/৳\d/);
    expect(serialized).not.toMatch(/% OFF/i);
  });
});
