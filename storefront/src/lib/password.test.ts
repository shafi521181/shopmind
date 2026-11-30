import { describe, expect, it } from "vitest";
import { createSalt, hashPassword, verifyPassword } from "./password";

describe("password helpers", () => {
  it("hashes and verifies without storing plaintext", async () => {
    const salt = createSalt();
    const hash = await hashPassword("secret-pass", salt);
    expect(hash).not.toContain("secret-pass");
    expect(await verifyPassword("secret-pass", salt, hash)).toBe(true);
    expect(await verifyPassword("wrong", salt, hash)).toBe(false);
  });
});
