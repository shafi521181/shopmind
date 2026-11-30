import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductPrice } from "./ProductPrice";

describe("ProductPrice", () => {
  it("renders price and compare-at when higher", () => {
    render(
      <ProductPrice
        price={{ amount: 1000, currency: "BDT" }}
        compareAtPrice={{ amount: 1500, currency: "BDT" }}
      />,
    );

    expect(screen.getByText("৳1,000")).toBeInTheDocument();
    expect(screen.getByText("৳1,500")).toBeInTheDocument();
  });
});
