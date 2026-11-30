import { describe, expect, it } from "vitest";
import { createEmptyDraft, validateCheckoutDraft } from "./checkout";

describe("validateCheckoutDraft", () => {
  it("returns inline field errors for incomplete guest checkout", () => {
    const draft = createEmptyDraft();
    const errors = validateCheckoutDraft(draft);
    expect(errors.email).toBeTruthy();
    expect(errors.contactName).toBeTruthy();
    expect(errors.phone).toBeTruthy();
    expect(errors["address.addressLine1"]).toBeTruthy();
  });

  it("accepts a valid Bangladesh mobile and address hierarchy", () => {
    const draft = createEmptyDraft();
    draft.email = "guest@example.com";
    draft.contactName = "Test Guest";
    draft.phone = "01712345678";
    draft.address = {
      name: "Test Guest",
      phone: "01712345678",
      addressLine1: "House 12, Road 4",
      division: "Dhaka",
      district: "Dhaka",
      area: "Gulshan",
    };
    expect(validateCheckoutDraft(draft)).toEqual({});
  });
});
