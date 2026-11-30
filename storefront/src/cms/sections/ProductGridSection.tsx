import { ProductRailSection } from "@/cms/sections/ProductRailSection";
import type { SectionRendererProps } from "@/cms/section-registry";

/** Dense product grid — same commerce binding as product_rail. */
export async function ProductGridSection(props: SectionRendererProps) {
  return <ProductRailSection {...props} />;
}
