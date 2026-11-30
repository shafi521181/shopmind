import type { SectionRendererProps } from "@/cms/section-registry";
import { contentString } from "@/cms/section-utils";
import { AiRecommendationClient } from "@/cms/sections/AiRecommendationClient";

export async function AiRecommendationSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "Selected for You";
  const limit = typeof content.limit === "number" ? content.limit : 8;

  return (
    <AiRecommendationClient
      headline={headline}
      query={contentString(content, "query") || headline}
      limit={limit}
    />
  );
}
