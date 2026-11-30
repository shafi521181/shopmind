"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

const FloatingAIAssistant = dynamic(
  () =>
    import("@/components/ai/FloatingAIAssistant").then(
      (mod) => mod.FloatingAIAssistant,
    ),
  {
    ssr: false,
    loading: () => null,
  },
);

/**
 * Lazy-loaded floating AI drawer.
 * Talks only to the app AI adapter — never OpenAI from the browser.
 * Hidden on full AI studio / floating Design demo routes (they own their chrome).
 */
export function AILauncher({ hidden = false }: { hidden?: boolean }) {
  const pathname = usePathname();
  const hideOnRoute =
    pathname === "/ai" ||
    pathname.startsWith("/ai/") ||
    pathname === "/search";

  if (hidden || hideOnRoute) return null;
  return <FloatingAIAssistant />;
}
