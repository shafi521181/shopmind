import type { Metadata } from "next";
import { CmsEditorialBand } from "@/cms/CmsEditorialBand";
import { AiAssistantDesignView } from "@/features/ai/components/AiAssistantDesignView";

export const metadata: Metadata = {
  title: "AI Shopping Assistant",
  description:
    "Conversational shopping concierge — acoustic engineering sessions with catalog-grounded recommendations.",
};

export default function AiStudioPage() {
  return (
    <>
      <CmsEditorialBand slug="ai-editorial" />
      <AiAssistantDesignView />
    </>
  );
}
