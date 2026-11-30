import type { Metadata } from "next";
import { FloatingConciergeDesignView } from "@/features/ai/components/FloatingConciergeDesignView";

export const metadata: Metadata = {
  title: "Contextual AI Shopping Concierge",
  description:
    "Floating ShopMind AI concierge drawer with contextual discovery over curated atelier merchandising.",
  robots: { index: false, follow: false },
};

/**
 * Design/contextual_floating_ai_shopping_concierge_assistant.html —
 * floating concierge body Design parity (header/footer from StorefrontShell).
 */
export default function FloatingConciergePage() {
  return <FloatingConciergeDesignView />;
}
