import { describe, expect, it } from "vitest";
import {
  listingQueryToSearchParams,
  parseListingQuery,
  withListingPatch,
} from "./listing-query";

describe("parseListingQuery", () => {
  it("parses multi brand, attributes, sort and page", () => {
    const query = parseListingQuery({
      q: "silk",
      brand: ["fixture-studio", "fixture-audio"],
      "attr.fabric": "jamdani",
      sort: "price_asc",
      page: "2",
      minPrice: "1000",
      maxPrice: "20000",
    });

    expect(query.q).toBe("silk");
    expect(query.brand).toEqual(["fixture-studio", "fixture-audio"]);
    expect(query.attributes?.fabric).toEqual(["jamdani"]);
    expect(query.sort).toBe("price_asc");
    expect(query.page).toBe(2);
    expect(query.minPrice).toBe(1000);
    expect(query.maxPrice).toBe(20000);
  });

  it("applies category default when omitted from URL", () => {
    const query = parseListingQuery({}, { category: "audio-tech" });
    expect(query.category).toBe("audio-tech");
  });

  it("applies brand default when omitted from URL", () => {
    const query = parseListingQuery({}, { brand: ["fixture-audio"] });
    expect(query.brand).toEqual(["fixture-audio"]);
  });
});

describe("listingQueryToSearchParams", () => {
  it("omits default relevance and page 1", () => {
    const sp = listingQueryToSearchParams({
      sort: "relevance",
      page: 1,
      pageSize: 12,
      brand: [],
      availability: [],
    });
    expect(sp.toString()).toBe("");
  });

  it("keeps a Bangla query and trims surrounding spaces", () => {
    const query = parseListingQuery({ q: "  শাড়ি  " });
    expect(query.q).toBe("শাড়ি");
    expect(listingQueryToSearchParams(query).get("q")).toBe("শাড়ি");
  });

  it("defaults product listings to 12 per page", () => {
    expect(parseListingQuery({}).pageSize).toBe(12);
  });

  it("keeps filters stable when patching page only", () => {
    const current = parseListingQuery({
      q: "audio",
      brand: "fixture-audio",
      sort: "newest",
    });
    const next = withListingPatch(current, { page: 3, resetPage: false });
    expect(next.q).toBe("audio");
    expect(next.brand).toEqual(["fixture-audio"]);
    expect(next.sort).toBe("newest");
    expect(next.page).toBe(3);
  });
});
