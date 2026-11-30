import { describe, expect, it } from "vitest";
import { formatMoney, localeToMoneyLocale } from "./format-money";

describe("formatMoney", () => {
  it("formats BDT with taka symbol for EN", () => {
    const value = formatMoney({ amount: 39900, currency: "BDT", locale: "en-BD" });
    expect(value).toContain("৳");
    expect(value).toContain("39,900");
  });

  it("maps locale codes for Bangla display conventions", () => {
    expect(localeToMoneyLocale("bn")).toBe("bn-BD");
    expect(localeToMoneyLocale("en")).toBe("en-BD");
    const bn = formatMoney({
      amount: 39900,
      currency: "BDT",
      locale: localeToMoneyLocale("bn"),
    });
    expect(bn.startsWith("৳")).toBe(true);
  });

  it("formats estimated USD with fraction digits", () => {
    const value = formatMoney({ amount: 12.34, currency: "USD", estimated: true, locale: "en-US" });
    expect(value).toContain("12.34");
  });
});
