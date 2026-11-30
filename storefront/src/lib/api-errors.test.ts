import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api-client";
import { classifyFailure, errorMessage } from "@/lib/api-errors";

describe("api-errors", () => {
  it("classifies timeout and inventory conflicts", () => {
    expect(classifyFailure(new ApiError("timed out", 408, { code: "timeout" }, "timeout"))).toBe(
      "timeout",
    );
    expect(
      classifyFailure(
        new ApiError("Insufficient stock", 422, {
          message: "Insufficient stock",
          errors: { quantity: ["Not enough inventory"] },
        }),
      ),
    ).toBe("inventory_conflict");
  });

  it("surfaces validation messages", () => {
    const err = new ApiError("Validation failed", 422, {
      message: "Validation failed",
      errors: { email: ["The email field is required."] },
    });
    expect(errorMessage(err)).toContain("email");
  });
});
