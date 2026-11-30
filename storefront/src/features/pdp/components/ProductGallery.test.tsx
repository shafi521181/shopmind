import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProductGallery } from "@/features/pdp/components/ProductGallery";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

afterEach(() => cleanup());

const media = [
  { url: "https://cdn.test/front.png", alt: "Front" },
  { url: "https://cdn.test/black.png", alt: "Black" },
  { url: "https://cdn.test/white.png", alt: "White" },
];

describe("ProductGallery variant focus", () => {
  it("jumps to the selected variant image and ignores unknown urls", () => {
    const { rerender } = render(<ProductGallery media={media} productTitle="Shirt" />);
    expect(screen.getByAltText("Front")).toBeTruthy();

    rerender(<ProductGallery media={media} productTitle="Shirt" focusUrl="https://cdn.test/white.png" />);
    expect(screen.getByAltText("White")).toBeTruthy();
    expect(screen.getByLabelText("Show image 3").getAttribute("aria-current")).toBe("true");

    rerender(<ProductGallery media={media} productTitle="Shirt" focusUrl="https://cdn.test/missing.png" />);
    expect(screen.getByAltText("White")).toBeTruthy();
  });
});
