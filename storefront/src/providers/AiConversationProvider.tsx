"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useAiConversation } from "@/hooks/useAiConversation";

type AiConversationContextValue = ReturnType<typeof useAiConversation>;

const AiConversationContext = createContext<AiConversationContextValue | null>(
  null,
);

export function AiConversationProvider({ children }: { children: ReactNode }) {
  const value = useAiConversation();
  return (
    <AiConversationContext.Provider value={value}>
      {children}
    </AiConversationContext.Provider>
  );
}

export function useSharedAiConversation(): AiConversationContextValue {
  const ctx = useContext(AiConversationContext);
  if (!ctx) {
    throw new Error(
      "useSharedAiConversation must be used within AiConversationProvider",
    );
  }
  return ctx;
}
