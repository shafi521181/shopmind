import { describe, expect, it } from "vitest";
import {
  isPublishableSectionType,
  PUBLISHABLE_SECTION_TYPES,
} from "@/features/cms/builder/publishableSections";

describe("publishableSections", () => {
  it("allows storefront-supported types only", () => {
    expect(isPublishableSectionType("editorial_hero")).toBe(true);
    expect(isPublishableSectionType("hero_slider")).toBe(true);
    expect(isPublishableSectionType("product_rail")).toBe(true);
    expect(isPublishableSectionType("corporate_rfq_form")).toBe(true);
    expect(PUBLISHABLE_SECTION_TYPES.length).toBe(31);
  });
});
