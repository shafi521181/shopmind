import { describe, expect, it } from "vitest";
import { ApiError } from "@/services/api-client";
import { errorMessage } from "@/lib/errors";

describe("errorMessage", () => {
  it("surfaces concurrency conflicts", () => {
    expect(errorMessage(new ApiError("Conflict", 409))).toMatch(/Concurrency conflict/i);
  });

  it("surfaces first validation error", () => {
    expect(
      errorMessage(
        new ApiError("Invalid", 422, {
          errors: { name: ["Name is required"] },
        }),
      ),
    ).toBe("Name is required");
  });
});
