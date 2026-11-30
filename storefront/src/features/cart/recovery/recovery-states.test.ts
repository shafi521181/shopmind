import { describe, expect, it } from "vitest";
import { classifyRecoveryError, recoveryErrorCopy } from "./recovery-states";

describe("cart recovery states", () => {
  it("classifies known API codes", () => {
    expect(classifyRecoveryError("recovery_token_used", 410)).toBe("recovery_token_used");
    expect(classifyRecoveryError("recovery_cart_forbidden", 403)).toBe("recovery_cart_forbidden");
    expect(classifyRecoveryError(undefined, 0)).toBe("network");
    expect(classifyRecoveryError(undefined, 500)).toBe("unknown");
  });

  it("returns safe customer copy without secrets", () => {
    const used = recoveryErrorCopy("recovery_token_used");
    expect(used.title.toLowerCase()).toContain("already used");
    expect(JSON.stringify(used)).not.toMatch(/token_hash|cart_token|password/i);

    const forbidden = recoveryErrorCopy("recovery_cart_forbidden");
    expect(forbidden.body.toLowerCase()).toContain("account");
  });
});
