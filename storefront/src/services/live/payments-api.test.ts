import { describe, expect, it } from "vitest";
import { isSafePaymentRedirect, mapPaymentReturnState } from "./payments-api";

describe("isSafePaymentRedirect", () => {
  it("allows known SSLCommerz and bKash hosts", () => {
    expect(isSafePaymentRedirect("https://sandbox.sslcommerz.com/EasyCheckOut/testguid")).toBe(true);
    expect(isSafePaymentRedirect("https://tokenized.sandbox.bka.sh/v1.2.0-beta/checkout")).toBe(true);
  });

  it("allows same-origin sandbox pay path", () => {
    expect(
      isSafePaymentRedirect(
        "http://127.0.0.1:3000/checkout/sandbox-pay?attempt=PAY-1",
        "http://127.0.0.1:3000",
      ),
    ).toBe(true);
  });

  it("rejects arbitrary or non-http URLs", () => {
    expect(isSafePaymentRedirect("javascript:alert(1)")).toBe(false);
    expect(isSafePaymentRedirect("https://evil.example/phish")).toBe(false);
    expect(isSafePaymentRedirect("http://127.0.0.1:3000/orders/confirmation")).toBe(false);
  });
});

describe("mapPaymentReturnState", () => {
  it("maps gateway/query hints to UI states", () => {
    expect(mapPaymentReturnState("succeeded")).toBe("success");
    expect(mapPaymentReturnState("failed")).toBe("failed");
    expect(mapPaymentReturnState("cancelled")).toBe("cancelled");
    expect(mapPaymentReturnState("requires_action")).toBe("pending");
    expect(mapPaymentReturnState(null)).toBe("pending");
  });
});
