import { ProductRailSection } from "@/cms/sections/ProductRailSection";
import type { SectionRendererProps } from "@/cms/section-registry";

export async function RelatedProductsSection(props: SectionRendererProps) {
  return <ProductRailSection {...props} />;
}
