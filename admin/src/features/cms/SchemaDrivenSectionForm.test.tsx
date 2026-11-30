import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SchemaDrivenSectionForm } from "@/features/cms/SchemaDrivenSectionForm";

describe("SchemaDrivenSectionForm", () => {
  it("renders layout, data source, style tokens, and array item controls", () => {
    const onContentChange = vi.fn();
    render(
      <SchemaDrivenSectionForm
        schema={{
          type: "hero_slider",
          layout_variants: ["full_bleed", "split"],
          data_sources: [],
          default_config: { headline: "", slides: [], autoplay: false },
        }}
        content={{
          headline: "Hero Title",
          slides: [{ headline: "Slide 1", body: "Copy" }],
          autoplay: false,
        }}
        layoutVariant="full_bleed"
        style={{ background: "warm", spacing: "normal", alignment: "left" }}
        dataSource={null}
        onContentChange={onContentChange}
        onLayoutVariantChange={vi.fn()}
        onDataSourceChange={vi.fn()}
        onStyleChange={vi.fn()}
        onPickImage={vi.fn()}
      />,
    );

    expect(screen.getByDisplayValue("Hero Title")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Slide 1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "+ Add item" })).toBeInTheDocument();
  });
});
